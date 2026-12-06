import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import { buildingColor, discoveryStyle } from './discoveryStyle.js';
import { project, visibleStreetTiles } from './liveMap.js';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

export default function OpenFreeMap({ coords, size, daylight, scale = 1, in3D, onReady, onProjection }) {

  const element = useRef(null);
  const map = useRef(null);
  const theme = useRef(daylight);
  const initial = useRef({ coords, daylight, scale });
  const pitched = useRef(false);
  const [renderState, setRenderState] = useState("loading");

  useEffect(() => {
    const { latitude, longitude } = initial.current.coords;
    let instance;
    try {
      instance = new MapLibreMap({
        container: element.current, center: [longitude, latitude], zoom: 17 + Math.log2(initial.current.scale),
        style: 'https://tiles.openfreemap.org/styles/bright',
        transformStyle: (_, source) => discoveryStyle(initial.current.daylight, source),
        interactive: false, attributionControl: false,
        renderWorldCopies: false
      });
      map.current = instance;
      instance.on('style.load', () => {
        if (!instance.getSource('openmaptiles') || instance.getLayer('hellow-building-heights')) return;
        const firstLabel = instance.getStyle().layers.find(layer => layer.type === 'symbol')?.id;
        instance.addLayer({
          id: 'hellow-building-heights',
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 15,
          filter: ['has', 'render_height'],
          layout: { visibility: pitched.current ? 'visible' : 'none' },
          paint: {
            'fill-extrusion-color': buildingColor(theme.current),
            'fill-extrusion-height': ['get', 'render_height'],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': .82
          }
        }, firstLabel);
      });
      let lastCamera = '';
      instance.on('move', () => {
        if (!pitched.current) return;
        const key = [instance.getCenter().toString(), instance.getZoom(), instance.getPitch(), instance.getBearing()].join(':');
        if (lastCamera === key) return;
        lastCamera = key;
        onProjection(() => ({ latitude, longitude }) => {
          const point = instance.project([longitude, latitude]);
          return { x: point.x - element.current.clientWidth / 2, y: point.y - element.current.clientHeight / 2 };
        });
      });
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
    if (map.current && theme.current !== daylight) {
      theme.current = daylight;
      map.current.setStyle('https://tiles.openfreemap.org/styles/bright', {
        diff: false,
        transformStyle: (_, source) => discoveryStyle(daylight, source)
      });
    }
  }, [daylight]);

  useEffect(() => {
    onReady(renderState === 'ready');
    return () => onReady(false);
  }, [renderState, onReady]);

  useEffect(() => {
    pitched.current = in3D;
    const instance = map.current;
    if (!instance) return;
    if (instance.getLayer('hellow-building-heights')) {
      instance.setLayoutProperty('hellow-building-heights', 'visibility', in3D ? 'visible' : 'none');
    }
    instance.easeTo({ pitch: in3D ? 47 : 0, bearing: 0, duration: 420 });
    if (!in3D) onProjection(null);
  }, [in3D, onProjection]);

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
