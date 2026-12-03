import { useEffect, useState } from 'react';
import { distanceMeters, NEARBY_RADIUS_METERS, updateRewardLocation } from './liveMap.js';

const localRoads = /^(residential|living_street|unclassified|tertiary|secondary|primary)$/;
const vehicleRoads = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|track|road)(?:_link)?$/;
const excludeAccess = /^(private|no|customers|permit|delivery|destination|members)$/;
const excludedArea = /^(park|garden|nature_reserve|playground|recreation_ground|parking)$/;

function areaExcluded(tags) {
  return tags.building && tags.building !== 'no'
    || [tags.leisure, tags.landuse, tags.amenity].some(value => excludedArea.test(value))
    || tags.boundary === 'protected_area' || excludeAccess.test(tags.access);
}

function distanceToLine(point, line) {
  let closest = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const dx = bx - ax, dy = by - ay;
    const length = dx * dx + dy * dy;
    const t = length ? Math.max(0, Math.min(1, ((point[0] - ax) * dx + (point[1] - ay) * dy) / length)) : 0;
    closest = Math.min(closest, Math.hypot(point[0] - (ax + t * dx), point[1] - (ay + t * dy)));
  }
  return closest;
}

function insidePolygon([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

export function sidewalkCandidates(elements, origin) {
  const lonScale = Math.max(1000, 111195 * Math.cos(origin.latitude * Math.PI / 180));
  const toXY = ({ lat, lon }) => [(lon - origin.longitude) * lonScale, (lat - origin.latitude) * 111195];
  const sidewalks = [], roads = [], areas = [];
  for (const { tags = {}, geometry, members, bounds } of elements) {
    const line = (geometry || []).filter(Boolean).map(toXY);
    if (areaExcluded(tags) && !vehicleRoads.test(tags.highway)) {
      if (line.length > 3 && line[0][0] === line.at(-1)[0] && line[0][1] === line.at(-1)[1]) areas.push(line);
      else if (bounds && (members || line.length > 3)) {
        const [x1, y1] = toXY({ lat: bounds.minlat, lon: bounds.minlon });
        const [x2, y2] = toXY({ lat: bounds.maxlat, lon: bounds.maxlon });
        areas.push([[x1, y1], [x2, y1], [x2, y2], [x1, y2]]);
      }
    }
    if (line.length < 2) continue;
    if (vehicleRoads.test(tags.highway)) {
      const width = Number(tags.width);
      roads.push({ line, local: localRoads.test(tags.highway) && !excludeAccess.test(tags.access),
        clearance: /^(motorway|trunk)/.test(tags.highway) ? 20
          : Math.max(3, Number.isFinite(width) && width > 0 ? width / 2 + 1 : 0, /primary|secondary/.test(tags.highway) ? 5 : 0) });
    }
    if (/^(footway|path)$/.test(tags.highway) && tags.footway === 'sidewalk' &&
      !excludeAccess.test(tags.foot) && !excludeAccess.test(tags.access) && !excludeAccess.test(tags['access:conditional']?.split(' ')[0]) &&
      !excludeAccess.test(tags['foot:conditional']?.split(' ')[0]) && tags.indoor !== 'yes' &&
      (!tags.tunnel || tags.tunnel === 'no') && (!tags.bridge || tags.bridge === 'no') && (!tags.layer || tags.layer === '0')) sidewalks.push(line);
  }
  const result = [];
  for (const line of sidewalks) for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 12));
    for (let step = 0; step < steps; step++) {
      const t = (step + 0.5) / steps;
      const point = [ax + (bx - ax) * t, ay + (by - ay) * t];
      if (Math.hypot(...point) > NEARBY_RADIUS_METERS + 120) continue;
      if (areas.some(area => insidePolygon(point, area) || distanceToLine(point, [...area, area[0]]) < 1)) continue;
      const surroundings = roads.map(road => ({ ...road, distance: distanceToLine(point, road.line) }));
      if (!surroundings.some(road => road.local && road.distance <= 26) ||
        surroundings.some(road => road.distance < road.clearance)) continue;
      result.push({ latitude: origin.latitude + point[1] / 111195, longitude: origin.longitude + point[0] / lonScale });
    }
  }
  return result;
}

export function placeSidewalkDrops(drops, candidates, coords, occupied = []) {
  const taken = [...occupied, ...drops.flatMap(drop => drop.position ? [drop.position] : [])];
  return drops.map(drop => {
    if (drop.position || drop.claimed || drop.caught) {
      return drop.position ? updateRewardLocation(drop, coords) : drop;
    }
    const ideal = updateRewardLocation(drop, coords).position;
    let winner, best = Infinity;
    for (const candidate of candidates) {
      if (distanceMeters(coords, candidate) > NEARBY_RADIUS_METERS ||
        taken.some(position => distanceMeters(position, candidate) < 14)) continue;
      const cost = distanceMeters(ideal, candidate);
      if (cost < best) { winner = candidate; best = cost; }
    }
    if (!winner) return drop;
    taken.push(winner);
    return updateRewardLocation({ ...drop, position: winner }, coords);
  });
}

export function useSidewalkCandidates(enabled, coords) {
  const [origin, setOrigin] = useState(null);
  const [result, setResult] = useState({ candidates: [], status: 'Waiting for location' });
  useEffect(() => {
    if (enabled && coords && (!origin || distanceMeters(coords, origin) > 115)) {
      setOrigin({ latitude: +coords.latitude.toFixed(3), longitude: +coords.longitude.toFixed(3) });
    }
  }, [enabled, coords, origin]);

  const latitude = origin?.latitude;
  const longitude = origin?.longitude;
  useEffect(() => {
    if (!enabled || latitude == null || longitude == null) return;
    const controller = new AbortController();
    const area = `(around:${NEARBY_RADIUS_METERS + 135},${latitude},${longitude})`;
    const query = `[out:json][timeout:13];(
      way["highway"~"^(footway|path)$"]["footway"="sidewalk"]${area};
      way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|track|road)(_link)?$"]${area};
      wr["building"]${area};wr["leisure"~"^(park|garden|nature_reserve|playground|recreation_ground)$"]${area};
      wr["landuse"="recreation_ground"]${area};wr["amenity"="parking"]${area};
      wr["boundary"="protected_area"]${area};wr["access"~"^(private|no|customers|permit|delivery|destination|members)$"]${area};
    );out geom;`;
    setResult({ candidates: [], status: 'Finding mapped sidewalks…' });
    async function load() {
      try {
        const endpoint = latitude >= 24 && longitude >= -170 && longitude <= -50
          ? 'https://ovp.dresel.systems/api-na/interpreter'
          : 'https://overpass.private.coffee/api/interpreter';
        const response = await fetch(`${endpoint}?${new URLSearchParams({ data: query })}`,
          { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(18000)]), credentials: 'omit' });
        if (!response.ok) throw new Error('Sidewalk data unavailable');
        const payload = await response.json();
        if (payload.remark || !Array.isArray(payload.elements)) throw new Error('Sidewalk data incomplete');
        const candidates = sidewalkCandidates(payload.elements, { latitude, longitude });
        if (!controller.signal.aborted) setResult({ candidates, status: candidates.length ? '' : 'No mapped public sidewalks for drops here' });
      } catch {
        if (!controller.signal.aborted) setResult({ candidates: [], status: 'Sidewalk data is temporarily unavailable' });
      }
    }
    void load();
    return () => controller.abort();
  }, [enabled, latitude, longitude]);
  return result;
}
