import { useEffect, useRef, useState } from 'react';

function readPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location isn’t available in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 30000,
      timeout: 12000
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

export function useProfileLocation() {
  const [location, setLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('');
  const [locating, setLocating] = useState(false);
  const request = useRef(null);

  useEffect(() => () => {
    request.current?.abort();
  }, []);

  async function showLocation() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLocating(true);
    setLocation(null);
    setLocationStatus('');
    try {
      const { coords } = await readPosition();
      if (controller.signal.aborted) return;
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
        setLocationStatus(error?.code === 1
          ? 'Allow location in your browser to show your address.'
          : error?.code === 2 || error?.code === 3 ? 'Your device couldn’t find its location. Try again.'
          : error?.name === 'TimeoutError' || error instanceof TypeError ? 'Address lookup is unavailable. Try again.'
          : error.message || 'Couldn’t show your address. Try again.');
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setLocating(false);
    }
  }

  return { location, locationStatus, locating, showLocation };
}
