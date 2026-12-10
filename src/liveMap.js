export const PRECISE_ACCURACY_METERS = 20;
const TILE_SIZE = 256;
export const MAP_ZOOM = 18;
const WORLD = TILE_SIZE * 2 ** MAP_ZOOM;
const radians = Math.PI / 180;

export function project(latitude, longitude) {
  const lat = Math.max(-85.05112878, Math.min(85.05112878, latitude)) * radians;
  return {
    x: WORLD * (longitude + 180) / 360,
    y: WORLD * (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2
  };
}

export const NEARBY_RADIUS_METERS = 250;

export function unproject({ x, y }) {
  return {
    longitude: ((x / WORLD * 360) % 360 + 360) % 360 - 180,
    latitude: Math.atan(Math.sinh(Math.PI * (1 - 2 * y / WORLD))) / radians
  };
}

export function mapRadiusPixels(meters, latitude) {
  const circumference = 2 * Math.PI * 6378137;
  return meters * WORLD / (circumference * Math.max(0.086, Math.cos(latitude * radians)));
}

export function screenOffset(center, target) {
  return {
    x: ((target.x - center.x + WORLD * 1.5) % WORLD) - WORLD / 2,
    y: target.y - center.y
  };
}

export function distanceMeters(a, b) {
  const h = Math.sin((b.latitude - a.latitude) * radians / 2) ** 2
    + Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians)
    * Math.sin((b.longitude - a.longitude) * radians / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

function rewardPosition(drop, coords) {
  const bearing = Math.atan2(drop.mapCoord.x - 50, 47 - drop.mapCoord.y);
  const angularDistance = drop.distanceFt / 3.28084 / 6371000;
  const lat = coords.latitude * radians;
  const lng = coords.longitude * radians;
  const targetLat = Math.asin(Math.sin(lat) * Math.cos(angularDistance) + Math.cos(lat) * Math.sin(angularDistance) * Math.cos(bearing));
  const targetLng = lng + Math.atan2(Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat), Math.cos(angularDistance) - Math.sin(lat) * Math.sin(targetLat));
  return { latitude: targetLat / radians, longitude: ((targetLng / radians + 540) % 360) - 180 };
}

export function updateRewardLocation(drop, coords) {
  const position = drop.position || rewardPosition(drop, coords);
  const meters = distanceMeters(coords, position);
  const distanceFt = Math.ceil(meters * 3.28084);
  const distanceMetersRounded = Math.round(meters);
  const walkMinutes = Math.max(1, Math.round(meters / 80));
  return {
    ...drop, position, distanceFt, distanceMeters: distanceMetersRounded, walkMinutes,
    distanceLabel: distanceFt < 30 ? `${distanceFt} ft away` : `${distanceMetersRounded}m (${walkMinutes} min)`
  };
}

// Place approximate coordinates inside the visible map and keep overlapping portraits tappable.
export function nearbyPinOffsets(peers, center, { width, height }, selfOffset = { x: 0, y: 0 }, panning = false, scale = 1, projection = null) {
  const maxX = Math.max(0, width / 2 - 32);
  const minY = Math.min(0, 240 - height / 2);
  const maxY = Math.max(0, height / 2 - 140);
  const points = [selfOffset];
  return peers.flatMap(peer => {
    const raw = screenOffset(center, project(peer.latitude, peer.longitude));
    const offset = projection?.(peer) ?? { x: raw.x * scale, y: raw.y * scale };
    const bound = ({ x, y }) => ({
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(minY, y))
    });
    if (panning && (Math.abs(offset.x) > maxX + 32 || Math.abs(offset.y) > height / 2 + 32)) return [];
    const target = bound(offset);
    let point = target;
    const fits = candidate => points.every(other => Math.abs(candidate.x - other.x) >= 49 || Math.abs(candidate.y - other.y) >= 64);
    if (!fits(point)) {
      const candidates = [];
      for (let y = minY; y <= maxY; y += 65) {
        for (let x = -maxX; x <= maxX; x += 50) candidates.push({ x, y });
      }
      candidates.sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y));
      point = candidates.find(fits);
    }
    if (!point) return [];
    points.push(point);
    return [{ peer, ...point, anchor: offset }];
  });
}

export function visibleStreetTiles(center, { width, height }, scale = 1) {
  const stepZoom = Math.min(1, Math.floor(Math.log2(scale)));
  const step = TILE_SIZE / 2 ** stepZoom;
  const count = WORLD / step;
  const tiles = [];
  for (let y = Math.max(0, Math.floor((center.y - height / (2 * scale)) / step));
    y < Math.min(count, Math.ceil((center.y + height / (2 * scale)) / step)); y++) {
    for (let x = Math.floor((center.x - width / (2 * scale)) / step);
      x < Math.ceil((center.x + width / (2 * scale)) / step); x++) {
      const tileX = ((x % count) + count) % count;
      const zoom = MAP_ZOOM + stepZoom;
      tiles.push({ key: `${zoom}/${x}/${y}`, path: `${zoom}/${tileX}/${y}.png`, size: step * scale,
        x: (x * step - center.x) * scale, y: (y * step - center.y) * scale });
    }
  }
  return tiles;
}

// Social rows are scoped by the server to the signed-in member.
export function mapWaveEffects(rooms, connectedIds) {
  const waves = new Map(rooms.filter(room => !room.session_id
    && !connectedIds.has(room.peer_id) && (room.waved || room.waved_back))
    .map(room => [room.peer_id, room]));
  return {
    selfGlow: [...waves.values()].some(room => room.waved) ? 'wave' : 'none',
    hasLine: id => waves.has(id),
    peerGlow: id => connectedIds.has(id) ? 'connected' : waves.get(id)?.waved_back ? 'wave' : 'none'
  };
}
