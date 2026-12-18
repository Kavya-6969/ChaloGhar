export interface StopCoordinate {
  stop: string;
  lat: number;
  lng: number;
  km: number;
  etaMin: number;
}

const PRESET_STOP_OFFSETS: Record<
  string,
  { distanceKm: number; bearingDeg: number }
> = {
  'Grand Palace': { distanceKm: 4.2, bearingDeg: 316 },
  'Hotel Taj': { distanceKm: 5.3, bearingDeg: 44 },
  'Railway Station': { distanceKm: 6.8, bearingDeg: 218 },
  Airport: { distanceKm: 11.4, bearingDeg: 132 },
};

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function offsetLatLng(
  lat: number,
  lng: number,
  distanceKm: number,
  bearingDeg: number
): { lat: number; lng: number } {
  const bearingRad = (bearingDeg * Math.PI) / 180;
  const dLat = (distanceKm * Math.cos(bearingRad)) / 111.32;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const dLng = (distanceKm * Math.sin(bearingRad)) / (111.32 * cosLat);
  return {
    lat: lat + dLat,
    lng: lng + dLng,
  };
}

export function getStopCoordinates(
  stops: string[],
  originLat: number,
  originLng: number
): StopCoordinate[] {
  const results: StopCoordinate[] = [];
  let customIdx = 0;

  for (const stop of stops) {
    const preset = PRESET_STOP_OFFSETS[stop];
    const spec = preset
      ? preset
      : (() => {
          const distanceKm = 3.8 + (customIdx % 3) * 2.4;
          const bearingDeg = (customIdx * 79 + 18) % 360;
          customIdx += 1;
          return { distanceKm, bearingDeg };
        })();

    const pos = offsetLatLng(
      originLat,
      originLng,
      spec.distanceKm,
      spec.bearingDeg
    );
    const exactKm = Number(
      haversineKm(originLat, originLng, pos.lat, pos.lng).toFixed(1)
    );
    const etaMin = Math.max(8, Math.round(exactKm * 2.2 + 3));

    results.push({
      stop,
      lat: pos.lat,
      lng: pos.lng,
      km: exactKm,
      etaMin,
    });
  }

  return results;
}

export function buildGoogleMapsRouteUrl(
  originLat: number,
  originLng: number,
  stops: string[]
): string | null {
  if (stops.length === 0) return null;
  const coords = getStopCoordinates(stops, originLat, originLng);
  if (coords.length === 0) return null;

  const origin = `${originLat.toFixed(6)},${originLng.toFixed(6)}`;
  const last = coords[coords.length - 1];
  const destination = `${last.lat.toFixed(6)},${last.lng.toFixed(6)}`;
  const params = new URLSearchParams({
    api: '1',
    origin,
    destination,
    travelmode: 'driving',
  });

  if (coords.length > 1) {
    const waypoints = coords
      .slice(0, -1)
      .map((c) => `${c.lat.toFixed(6)},${c.lng.toFixed(6)}`)
      .join('|');
    params.set('waypoints', waypoints);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
