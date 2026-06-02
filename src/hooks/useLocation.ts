"use client";

import { useState } from "react";

type LocationCoords = {
  lat: number;
  lon: number;
} | null;

export function useLocation() {
  const [location, setLocation] = useState<LocationCoords>(null);
  const [error, setError] = useState<string | null>(null);

  function getLocation() {
    if (!("geolocation" in navigator)) {
      setError("Geolocation is unavailable in this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos: GeolocationPosition) => {
        setError(null);
        setLocation({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
      },
      () => {
        setError("Location access denied. Using command-center fallback.");
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return { location, error, getLocation };
}
