// src/hooks/useGeolocation.js
// Custom hook that asks the browser for GPS coordinates
// and keeps them updated as the user moves

import { useState, useEffect } from 'react';

export function useGeolocation() {
  const [location, setLocation] = useState(null);  // { lat, lng }
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Your browser does not support geolocation.');
      return;
    }

    // Get position once immediately
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => setError(err.message),
      { enableHighAccuracy: true }
    );

    // Then watch for changes (if user moves)
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => setError(err.message),
      { enableHighAccuracy: true, maximumAge: 30000 }
    );

    // Cleanup: stop watching when component unmounts
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return { location, error };
}
