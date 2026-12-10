import { useEffect, useRef, useState } from 'react';
import { distanceMeters, PRECISE_ACCURACY_METERS } from './liveMap.js';

const emptyPeers = [];
const offline = { p_lat: null, p_lon: null, p_accuracy: null, p_fix_at: null };
const maximumFixAge = 55000;
const maximumAccuracy = 250;

async function withLocationTimeout(request, parent) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (parent?.aborted) abort();
  else parent?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 8000);
  try {
    return await request(controller.signal);
  } finally {
    clearTimeout(timer);
    parent?.removeEventListener('abort', abort);
  }
}

const locationOptions = { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 };

export function useLivePosition(onError, requestVersion = 0) {
  const [position, setPosition] = useState(null);
  const [accuracyStatus, setAccuracyStatus] = useState('');
  const onErrorRef = useRef(onError);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  useEffect(() => {
    const geolocation = navigator.geolocation;
    if (!geolocation) {
      onErrorRef.current('Location is unavailable in this browser.');
      return;
    }

    let watch;
    let retry;
    let generation = 0;
    let latestTimestamp = 0;
    let lastFallback = 0;
    function stop() {
      generation++;
      if (watch !== undefined) geolocation.clearWatch(watch);
      clearTimeout(retry);
    }

    function start() {
      stop();
      if (document.hidden) return;
      const current = generation;
      function scheduleRefresh() {
        clearTimeout(retry);
        // A stationary device may stop emitting watch updates. Reacquire
        // through the same watcher so verification can still require a fresh fix.
        retry = setTimeout(start, 20000);
      }
      scheduleRefresh();
      function receive(fix) {
        if (generation !== current || fix.timestamp <= latestTimestamp
          || Date.now() - fix.timestamp >= maximumFixAge
          || !Number.isFinite(fix.coords.accuracy) || fix.coords.accuracy < 0) return;
        latestTimestamp = fix.timestamp;
        setPosition(fix);
        onErrorRef.current('');
        setAccuracyStatus((fix.approximate || fix.coords.accuracy > PRECISE_ACCURACY_METERS)
          ? `Approximate location (±${Math.ceil(fix.coords.accuracy)} m). Waiting for precise GPS.`
          : '');
        scheduleRefresh();
      }
      watch = geolocation.watchPosition(receive, error => {
        if (generation !== current) return;
        if (error.code === 1) {
          stop();
          setPosition(null);
          setAccuracyStatus('');
          onErrorRef.current('Allow location for HELLOW in your browser settings, then try again.');
          return;
        }
        setAccuracyStatus('Waiting for a fresh GPS fix. Check Location Services and Precise Location.');
        if (Date.now() - lastFallback < 45000) return;
        lastFallback = Date.now();
        geolocation.clearWatch(watch);
        watch = undefined;
        clearTimeout(retry);
        geolocation.getCurrentPosition(fix => {
          if (generation !== current) return;
          // The fallback is discovery only, even if the browser reports a low uncertainty.
          receive({ timestamp: fix.timestamp, coords: fix.coords, approximate: true });
          start();
        }, () => { if (generation === current) start(); },
        { enableHighAccuracy: false, maximumAge: 0, timeout: 6500 });
      }, locationOptions);
    }

    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', start);
    };
  }, [requestVersion]);
  return { position, accuracyStatus };
}

export function useMapMarkerPosition(position) {
  const [accepted, setAccepted] = useState(null);
  const [marker, setMarker] = useState(null);
  const displayed = useRef(null);
  useEffect(() => {
    const next = position?.coords;
    setAccepted(previous => {
      if (!next) return null;
      if (position.approximate || next.accuracy > PRECISE_ACCURACY_METERS) {
        // A coarse initial fix can orient the map without moving an established pin.
        return previous || (next.accuracy <= maximumAccuracy ? { latitude: next.latitude, longitude: next.longitude, accuracy: next.accuracy, approximate: true } : null);
      }
      if (!previous || previous.approximate
        || distanceMeters(previous, next) >= 5) return next;
      return previous;
    });
  }, [position]);

  useEffect(() => {
    let frame;
    const from = displayed.current;
    function show(coords) {
      displayed.current = coords;
      setMarker(coords);
    }
    if (!accepted || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(accepted);
      return;
    }
    const started = performance.now();
    const longitudeDelta = ((accepted.longitude - from.longitude + 540) % 360) - 180;
    function animate(now) {
      const fraction = Math.min(1, (now - started) / 800);
      if (fraction === 1) {
        show(accepted);
        return;
      }
      const progress = fraction * fraction * (3 - 2 * fraction);
      show({
        latitude: from.latitude + (accepted.latitude - from.latitude) * progress,
        longitude: ((from.longitude + longitudeDelta * progress + 540) % 360) - 180,
      });
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [accepted]);

  return { accepted, marker };
}

export function useLiveAddress(enabled, position) {
  const [address, setAddress] = useState(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(position);
  useEffect(() => { latest.current = position; }, [position]);
  const ready = Boolean(position);
  useEffect(() => {
    if (!enabled || !ready) {
      setAddress(null);
      setFailed(false);
      return;
    }
    let lastCoords;
    let timer;
    const controller = new AbortController();
    async function lookup() {
      const coords = latest.current?.coords;
      if (!document.hidden && coords && (!lastCoords || distanceMeters(lastCoords, coords) >= 10 || (lastCoords.accuracy > 100 && coords.accuracy <= 100))) {
        const url = new URL('https://photon.komoot.io/reverse');
        url.search = new URLSearchParams({ lat: coords.latitude.toFixed(5), lon: coords.longitude.toFixed(5), limit: '1', radius: '1' });
        try {
          const result = await withLocationTimeout(signal => fetch(url, { signal, referrerPolicy: 'no-referrer' }), controller.signal);
          if (!result.ok) throw new Error('Address lookup failed');
          const place = (await result.json()).features?.[0]?.properties;
          if (controller.signal.aborted) return;
          const street = place?.street || (place?.type === 'street' ? place.name : '');
          const number = coords.accuracy <= 100 && street ? place?.housenumber : '';
          const town = place?.city || place?.locality || (['city', 'locality', 'district'].includes(place?.type) ? place.name : '') || place?.district || place?.county;
          setAddress({ street: [number, street].filter(Boolean).join(' '), town });
          setFailed(!street && !town);
          lastCoords = coords;
        } catch {
          if (!controller.signal.aborted) setFailed(true);
        }
      }
      if (!controller.signal.aborted) timer = setTimeout(lookup, 2500);
    }
    void lookup();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [enabled, ready]);
  return { address, failed };
}

export function useNearby(client, enabled, position) {
  const [peers, setPeers] = useState(emptyPeers);
  const [publishedPosition, setPublishedPosition] = useState(null);
  const [status, setStatus] = useState('Finding a fresh location…');
  const latest = useRef(position);
  const updateNow = useRef(null);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    latest.current = position;
    updateNow.current?.();
  }, [position]);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let pending = false;
    let publishedAt = 0;
    let sentFix = null;
    let present = false;

    function send(args) {
      const job = queue.current.catch(() => {}).then(() => withLocationTimeout(signal => client.rpc('hellow_publish_device_location', args).abortSignal(signal)));
      queue.current = job.catch(() => {});
      return job;
    }

    function takeOffline() {
      setPeers(emptyPeers);
      setPublishedPosition(null);
      if (present) {
        present = false;
        void send(offline).catch(() => {});
      }
    }

    async function run() {
      if (stopped || document.hidden) return;
      const fix = latest.current;
      if (!fix || Date.now() - fix.timestamp >= maximumFixAge || fix.coords.accuracy > maximumAccuracy) {
        takeOffline();
        setStatus(fix?.coords.accuracy > maximumAccuracy
          ? 'Location is too broad. Enable Precise Location for your browser.'
          : 'Finding a fresh location…');
        return;
      }
      if (pending || Date.now() - publishedAt < 1500) return;
      if (sentFix === fix && Date.now() - publishedAt < 4000) return;
      const coords = fix.coords;
      pending = true;
      present = true;
      sentFix = fix;
      publishedAt = Date.now();
      try {
        const { data, error } = await send({ p_lat: coords.latitude, p_lon: coords.longitude, p_accuracy: coords.accuracy, p_fix_at: fix.approximate ? null : new Date(fix.timestamp).toISOString() });
        if (stopped || document.hidden || !present) return;
        if (error) throw error;
        setPeers(data || emptyPeers);
        setPublishedPosition(previous => previous && distanceMeters(previous, coords) < 30 ? previous : coords);
        setStatus('Nearby is on');
      } catch {
        if (!stopped && !document.hidden) setStatus('Nearby is temporarily unavailable. Retrying…');
      } finally {
        pending = false;
      }
    }

    function visibility() {
      // Existing presence can expire naturally when iOS briefly backgrounds the page.
      // An explicit toggle-off still removes it immediately.
      if (document.hidden) return;
      publishedAt = 0;
      void run();
    }

    updateNow.current = run;
    void run();
    const timer = setInterval(run, 4000);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      stopped = true;
      updateNow.current = null;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      takeOffline();
      setStatus('Finding a fresh location…');
    };
  }, [client, enabled]);

  return { peers: enabled ? peers : emptyPeers, status, publishedPosition: enabled ? publishedPosition : null };
}
