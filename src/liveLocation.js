import { useEffect, useRef, useState } from 'react';
import { distanceMeters } from './liveMap.js';

const emptyPeers = [];
const offline = { p_lat: null, p_lon: null, p_accuracy: null };

export function useLivePosition(enabled, onError) {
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
    let recentFix = 0;
    let warned = false;
    function stop() {
      generation++;
      navigator.geolocation.clearWatch(watch);
      clearInterval(heartbeat);
    }
    function start() {
      stop();
      if (document.hidden) return;
      const current = generation;
      const receive = fix => {
        if (generation !== current || fix.timestamp < recentFix) return;
        recentFix = fix.timestamp;
        warned = false;
        setPosition(fix);
      };
      const fail = error => {
        if (generation !== current || warned || error.code !== 1 && recentFix > Date.now() - 25000) return;
        warned = true;
        onErrorRef.current(error.code === 1
          ? 'Allow location for HELLOW in your browser settings, then try again.'
          : 'Waiting for a GPS fix. Check that your device’s Location Services are on.');
      };
      const options = { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 };
      watch = navigator.geolocation.watchPosition(receive, fail, options);
      function refresh() {
        if (Date.now() - recentFix < 10000) return;
        navigator.geolocation.getCurrentPosition(receive, fail, options);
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
  }, [enabled]);
  return position;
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
          const result = await fetch(url, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]), referrerPolicy: 'no-referrer' });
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
  const [status, setStatus] = useState('Waiting for location…');
  const latest = useRef(position);
  const queue = useRef(Promise.resolve());
  useEffect(() => { latest.current = position; }, [position]);
  const ready = Boolean(position);

  useEffect(() => {
    if (!enabled || !ready) return;
    let stopped = false;
    let timer;
    const run = async () => {
      const fix = latest.current;
      const valid = !document.hidden && Date.now() - fix.timestamp < 25000 && fix.coords.accuracy <= 150;
      const args = valid ? { p_lat: fix.coords.latitude, p_lon: fix.coords.longitude, p_accuracy: fix.coords.accuracy } : offline;
      queue.current = queue.current.catch(() => {}).then(() => stopped ? null : client.rpc('hellow_nearby_profiles', args));
      try {
        const result = await queue.current;
        if (stopped || !result) return;
        if (result.error) throw result.error;
        setPeers(valid ? result.data || emptyPeers : emptyPeers);
        setStatus(valid ? 'Nearby is on' : 'Waiting for a precise location…');
      } catch {
        if (!stopped) {
          setPeers(emptyPeers);
          setStatus('Nearby is temporarily unavailable');
        }
      } finally {
        if (!stopped) timer = setTimeout(run, 7000);
      }
    };
    function visibility() {
      if (!document.hidden) return;
      setPeers(emptyPeers);
      queue.current = queue.current.catch(() => {}).then(() => client.rpc('hellow_nearby_profiles', offline)).catch(() => {});
    }
    void run();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      stopped = true;
      clearTimeout(timer);
      setPeers(emptyPeers);
      setStatus('Waiting for location…');
      document.removeEventListener('visibilitychange', visibility);
      queue.current = queue.current.catch(() => {}).then(() => client.rpc('hellow_nearby_profiles', offline)).catch(() => {});
    };
  }, [client, enabled, ready]);
  return { peers: enabled ? peers : emptyPeers, status };
}
