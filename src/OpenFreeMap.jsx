import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import { getPosition } from 'suncalc';
import { project, visibleStreetTiles } from './liveMap.js';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

function isDaylight({ latitude, longitude }) {
  // The geometric horizon corrected for the apparent edge of the sun at sunrise.
  return getPosition(new Date(), latitude, longitude).altitude >= -0.833 * Math.PI / 180;
}

function mapStyle(coords) {
  return `https://tiles.openfreemap.org/styles/${isDaylight(coords) ? 'bright' : 'dark'}`;
}

export default function OpenFreeMap({ coords, size }) {
  const element = useRef(null);
  const map = useRef(null);
  const style = useRef('');
  const initial = useRef(coords);
  const [renderState, setRenderState] = useState("loading");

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
      instance.on('sourcedata', event => {
        if (event.sourceId === 'openmaptiles' && event.tile?.hasData()) {
          instance.once('render', () => setRenderState('ready'));
        }
      });
      instance.on('error', () => setRenderState(current => current === 'ready' ? current : 'fallback'));
      instance.on('webglcontextlost', () => setRenderState('fallback'));
      instance.on('webglcontextrestored', () => setRenderState('loading'));
    } catch {
      setRenderState('fallback');
    }
    const timeout = setTimeout(() => setRenderState(current => current === 'ready' ? current : 'fallback'), 4500);
    return () => { clearTimeout(timeout); instance?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const update = () => {
      const nextStyle = mapStyle(coords);
      if (map.current && style.current !== nextStyle) {
        setRenderState('fallback');
        map.current.setStyle(nextStyle);
        style.current = nextStyle;
      }
    };
    map.current?.jumpTo({ center: [coords.longitude, coords.latitude] });
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [coords]);

  useEffect(() => { map.current?.resize(); }, [size.width, size.height]);

  const fallbackTiles = renderState === 'fallback'
    ? visibleStreetTiles(project(coords.latitude, coords.longitude), size) : [];
  return (
    <div aria-label="Street map" className="pointer-events-none absolute inset-0 overflow-hidden">
      {fallbackTiles.length > 0 && <div data-map-fallback className="absolute inset-0" style={{
        filter: isDaylight(coords) ? undefined : 'invert(.86) hue-rotate(175deg) brightness(.93) contrast(1.18)'
      }}>
        {fallbackTiles.map(tile => <img key={tile.key} src={`https://tile.openstreetmap.org/${tile.path}`}
          alt="" width={256} height={256} draggable={false}
          className="absolute left-1/2 top-1/2 max-w-none"
          style={{ transform: `translate(${tile.x}px, ${tile.y}px)` }} />)}
      </div>}
      <div ref={element} data-map-renderer={renderState} aria-hidden="true" className="h-full w-full"
        style={{ opacity: renderState === 'ready' ? 1 : 0 }} />
    </div>
  );
}
