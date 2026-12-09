import { useEffect, useState } from 'react';
import { MAP_ZOOM, unproject } from './liveMap.js';

export const MIN_DISCOVERY_SCALE = 2 ** (3 - MAP_ZOOM);
const empty = [];

export function useNationwideDiscovery(client, enabled, center, scale, size) {
  const [result, setResult] = useState({ rows: empty, loading: false, error: false });
  const zoom = MAP_ZOOM + Math.log2(scale);
  const grid = zoom < 5 ? 12 : zoom < 7 ? 4 : zoom < 9 ? 1 : zoom < 11 ? 0.25 : 0;
  const width = size.width / (2 * scale);
  const height = size.height / (2 * scale);
  const southwest = unproject({ x: center.x - width, y: center.y + height });
  const northeast = unproject({ x: center.x + width, y: center.y - height });
  const fullWorld = width * 2 >= 256 * 2 ** MAP_ZOOM;
  const west = fullWorld ? -180 : Math.floor(southwest.longitude * 10) / 10;
  const east = fullWorld ? 180 : Math.ceil(northeast.longitude * 10) / 10;
  const south = Math.max(-85.1, Math.floor(southwest.latitude * 10) / 10);
  const north = Math.min(85.1, Math.ceil(northeast.latitude * 10) / 10);
  const canLoad = enabled && size.width > 0 && size.height > 0;

  useEffect(() => {
    if (!canLoad) return;
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const { data, error } = await client.rpc('hellow_discover_viewport', {
          p_west: west, p_south: south, p_east: east, p_north: north, p_grid: grid
        }).abortSignal(controller.signal);
        if (!controller.signal.aborted) setResult({ rows: data || empty, loading: false, error: Boolean(error) });
      } finally {
        pending = false;
      }
    }
    setResult(current => ({ ...current, loading: true, error: false }));
    const debounce = setTimeout(refresh, 300);
    const heartbeat = setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      clearTimeout(debounce);
      clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [client, canLoad, west, south, east, north, grid]);

  return canLoad ? result : { rows: empty, loading: false, error: false };
}

export function useNationwideVisibility(client) {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    client.rpc('hellow_nationwide_visibility').then(({ data, error }) => {
      if (active && !error) {
        setEnabled(data);
        setReady(true);
      }
    });
    return () => { active = false; };
  }, [client]);

  async function save(value, notify) {
    setSaving(true);
    try {
      const { data, error } = await client.rpc('hellow_nationwide_visibility', { p_enabled: value });
      if (error) notify('Could not update nationwide visibility.');
      else setEnabled(data);
    } finally {
      setSaving(false);
    }
  }

  return { enabled, ready, saving, save };
}
