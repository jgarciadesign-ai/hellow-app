import { useEffect, useState } from 'react';
import { getPosition } from 'suncalc';

export function useMapDaylight(coords) {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    if (!coords) return;
    const timer = setInterval(() => setTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, [Boolean(coords)]);
  // Include the apparent solar edge so this threshold follows local sunrise and sunset.
  return !coords || getPosition(time, coords.latitude, coords.longitude).altitude >= -0.833 * Math.PI / 180;
}
