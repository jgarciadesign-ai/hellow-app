import { useEffect, useRef, useState } from 'react';

function readPosition(enableHighAccuracy) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location isn’t available in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy,
      maximumAge: enableHighAccuracy ? 0 : 60000,
      timeout: enableHighAccuracy ? 12000 : 6500
    });
  });
}

export function formatAddress(place = {}, accuracy = Infinity) {
  const road = place.street || (place.type === 'street' ? place.name : '');
  const number = accuracy <= 100 ? place.housenumber : '';
  const locality = ['city', 'locality', 'district'].includes(place.type) ? place.name : '';
  return {
    street: [number && road ? number : '', road].filter(Boolean).join(' '),
    town: place.city || place.locality || locality || place.district || place.county || ''
  };
}

async function findPosition(recentPosition, signal) {
  if (recentPosition && Date.now() - recentPosition.timestamp < 60000 && recentPosition.coords.accuracy <= 100) {
    return recentPosition;
  }
  const first = await readPosition(false).catch(error => {
    if (error?.code !== 2 && error?.code !== 3) throw error;
    return null;
  });
  if (signal.aborted || first?.coords.accuracy <= 100) return first;
  try {
    const precise = await readPosition(true);
    return first && first.coords.accuracy < precise.coords.accuracy ? first : precise;
  } catch (error) {
    if (first && (error?.code === 2 || error?.code === 3)) return first;
    throw error;
  }
}

export function useProfileLocation(recentPosition) {
  const [location, setLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const request = useRef(null);

  useEffect(() => () => {
    request.current?.abort();
  }, []);

  async function showLocation(notify) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLocating(true);
    notify('Photon looks up your address. Only you see it in HELLOW.');
    try {
      const position = await findPosition(recentPosition.current, controller.signal);
      if (controller.signal.aborted) return;
      const { coords } = position;
      const url = new URL('https://photon.komoot.io/reverse');
      url.search = new URLSearchParams({
        lat: coords.latitude.toFixed(5),
        lon: coords.longitude.toFixed(5),
        limit: '1',
        radius: '1'
      });
      const response = await fetch(url, {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
        referrerPolicy: 'no-referrer',
        credentials: 'omit'
      });
      if (!response.ok) throw new Error('Address lookup is unavailable. Try again.');
      const result = await response.json();
      const address = formatAddress(result.features?.[0]?.properties, coords.accuracy);
      if (!address.street && !address.town) throw new Error('No nearby address was found.');
      setLocation(address);
    } catch (error) {
      if (!controller.signal.aborted) {
        notify(error?.code === 1
          ? 'Allow location for HELLOW in your browser settings, then try again.'
          : error?.code === 2 || error?.code === 3 ? 'Location unavailable. Turn on device Location Services and Wi-Fi, then try again.'
          : error?.name === 'TimeoutError' || error instanceof TypeError ? 'Address lookup is unavailable. Try again.'
          : error.message || 'Couldn’t show your address. Try again.');
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setLocating(false);
    }
  }

  return { location, locating, showLocation };
}
