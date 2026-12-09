import { useEffect, useRef, useState } from 'react';
import { distanceMeters } from './liveMap.js';

const emptyPeers = [];
const offline = { p_lat: null, p_lon: null, p_accuracy: null };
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

export function useLivePosition(enabled, onError, requestVersion = 0) {
  const [position, setPosition] = useState(null);
  const onErrorRef = useRef(onError);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  useEffect(() => {
    if (!enabled) {
      setPosition(null);
      return;
    }
    if (!navigator.geolocation) {
      onErrorRef.current('Location is unavailable in this browser.');
      return;
    }
    let generation = 0;
    let watch;
    let heartbeat;
    let recentFix = null;
    let warned = false;
    let fallbackPending = false;
    let refreshPending = false;
    function stop() {
      generation++;
      navigator.geolocation.clearWatch(watch);
      refreshPending = false;
      fallbackPending = false;
      clearInterval(heartbeat);
    }
    function start() {
      stop();
      if (document.hidden) return;
      const current = generation;
      const receive = fix => {
        if (generation !== current || fix.timestamp < (recentFix?.timestamp ?? 0)) return;
        if (Date.now() - fix.timestamp >= maximumFixAge) return;
        if (recentFix && Date.now() - recentFix.timestamp < 18000
          && fix.coords.accuracy > maximumAccuracy && recentFix.coords.accuracy <= maximumAccuracy) return;
        recentFix = fix;
        warned = false;
        setPosition(fix);
      };
      function warn(error) {
        if (generation !== current || warned || error.code !== 1 && recentFix?.timestamp > Date.now() - maximumFixAge) return;
        warned = true;
        if (error.code === 1) { recentFix = null; setPosition(null); }
        onErrorRef.current(error.code === 1
          ? 'Allow location for HELLOW in your browser settings, then try again.'
          : 'Your browser hasn’t provided a fresh location. Check Location Services and this site’s location permission.');
      }
      function requestNetworkFix() {
        if (generation !== current || document.hidden || fallbackPending) return;
        fallbackPending = true;
        navigator.geolocation.getCurrentPosition(
          fix => { if (generation === current) fallbackPending = false; receive(fix); },
          reason => { if (generation === current) fallbackPending = false; warn(reason); },
          { enableHighAccuracy: false, maximumAge: 0, timeout: 6500 }
        );
      }
      function fail(error) {
        if (error.code === 1) warn(error);
        else requestNetworkFix();
      }
      const options = { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 };
      // Desktops can often obtain a network-assisted fix before the high-accuracy request finishes.
      requestNetworkFix();
      watch = navigator.geolocation.watchPosition(receive, fail, options);
      function refresh() {
        if (refreshPending || Date.now() - (recentFix?.timestamp ?? 0) < 10000) return;
        refreshPending = true;
        navigator.geolocation.getCurrentPosition(
          fix => { if (generation === current) refreshPending = false; receive(fix); },
          error => { if (generation === current) refreshPending = false; fail(error); },
          { ...options, maximumAge: 0 }
        );
      }
      refresh();
      heartbeat = setInterval(refresh, 12000);
    }
    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', start);
    };
  }, [enabled, requestVersion]);
  return position;
}

// Stabilize only the visual marker. Presence and proximity still use the raw device fix.
export function useMapMarkerPosition(position) {
  const [marker, setMarker] = useState(null);
  useEffect(() => {
    const next = position?.coords;
    setMarker(previous => {
      if (!next || !previous) return next ?? null;
      const movement = distanceMeters(previous, next);
      const jitter = Math.min(7, Math.max(2, Math.min(previous.accuracy, next.accuracy) * 0.25));
      if (movement < jitter && next.accuracy >= previous.accuracy * 0.7) return previous;
      return next;
    });
  }, [position]);
  return marker;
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
      const job = queue.current.catch(() => {}).then(() => withLocationTimeout(signal => client.rpc('hellow_nearby_profiles', args).abortSignal(signal)));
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
        const { data, error } = await send({ p_lat: coords.latitude, p_lon: coords.longitude, p_accuracy: coords.accuracy });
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
