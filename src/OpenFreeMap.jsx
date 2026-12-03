import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, AttributionControl, setWorkerUrl } from 'maplibre-gl';
import { getPosition } from 'suncalc';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

function mapStyle({ latitude, longitude }) {
  // The geometric horizon corrected for the apparent edge of the sun at sunrise.
  const bright = getPosition(new Date(), latitude, longitude).altitude >= -0.833 * Math.PI / 180;
  return `https://tiles.openfreemap.org/styles/${bright ? 'bright' : 'dark'}`;
}

export default function OpenFreeMap({ coords }) {
  const element = useRef(null);
  const map = useRef(null);
  const style = useRef('');
  const initial = useRef(coords);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const { latitude, longitude } = initial.current;
    style.current = mapStyle(initial.current);
    let instance;
    try {
      instance = new MapLibreMap({
        container: element.current, center: [longitude, latitude], zoom: 17,
        style: style.current, interactive: false, attributionControl: false,
        renderWorldCopies: false
      });
      map.current = instance;
      instance.addControl(new AttributionControl({ compact: false }), 'bottom-right');
      instance.on('error', () => {
        if (!instance.loaded()) setUnavailable(true);
      });
      instance.on('idle', () => setUnavailable(false));
    } catch {
      setUnavailable(true);
    }
    return () => { instance?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const update = () => {
      const nextStyle = mapStyle(coords);
      if (map.current && style.current !== nextStyle) {
        map.current.setStyle(nextStyle);
        style.current = nextStyle;
      }
    };
    map.current?.jumpTo({ center: [coords.longitude, coords.latitude] });
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [coords]);

  return <>
    <div ref={element} aria-label="OpenFreeMap" className="hellow-open-map absolute inset-0" />
    {unavailable && <span className="absolute left-4 top-48 rounded-lg bg-black/80 px-2 py-1 text-xs">Base map temporarily unavailable</span>}
  </>;
}
