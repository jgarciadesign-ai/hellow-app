import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import { project, visibleStreetTiles } from './liveMap.js';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

export default function OpenFreeMap({ coords, size, daylight, scale = 1 }) {
  const styleUrl = `https://tiles.openfreemap.org/styles/${daylight ? 'bright' : 'dark'}`;
  const element = useRef(null);
  const map = useRef(null);
  const style = useRef('');
  const initial = useRef({ coords, styleUrl, scale });
  const [renderState, setRenderState] = useState("loading");

  useEffect(() => {
    const { latitude, longitude } = initial.current.coords;
    style.current = initial.current.styleUrl;
    let instance;
    try {
      instance = new MapLibreMap({
        container: element.current, center: [longitude, latitude], zoom: 17 + Math.log2(initial.current.scale),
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
    if (map.current && style.current !== styleUrl) {
      setRenderState('fallback');
      map.current.setStyle(styleUrl);
      style.current = styleUrl;
    }
  }, [styleUrl]);

  useLayoutEffect(() => {
    map.current?.jumpTo({ center: [coords.longitude, coords.latitude], zoom: 17 + Math.log2(scale) });
  }, [coords.latitude, coords.longitude, scale]);

  useEffect(() => { map.current?.resize(); }, [size.width, size.height]);

  const fallbackTiles = renderState === 'fallback'
    ? visibleStreetTiles(project(coords.latitude, coords.longitude), size, scale) : [];
  return (
    <div aria-label="Street map" className="pointer-events-none absolute inset-0 overflow-hidden">
      {fallbackTiles.length > 0 && <div data-map-fallback className="absolute inset-0" style={{
        filter: daylight ? undefined : 'invert(.86) hue-rotate(175deg) brightness(.93) contrast(1.18)'
      }}>
        {fallbackTiles.map(tile => <img key={tile.key} src={`https://tile.openstreetmap.org/${tile.path}`}
          alt="" width={tile.size} height={tile.size} draggable={false}
          className="absolute left-1/2 top-1/2 max-w-none"
          style={{ width: tile.size, height: tile.size, transform: `translate(${tile.x}px, ${tile.y}px)` }} />)}
      </div>}
      <div ref={element} data-map-renderer={renderState} aria-hidden="true" className="h-full w-full"
        style={{ opacity: renderState === 'ready' ? 1 : 0 }} />
    </div>
  );
}
