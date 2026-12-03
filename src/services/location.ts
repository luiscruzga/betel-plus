import * as Location from 'expo-location';

export type Coords = { lat: number; lng: number };

export class LocationError extends Error {}

/** Pide permiso (solo en primer plano) y devuelve la posición actual con el GPS nativo o el del navegador. */
export async function getCurrentCoords(): Promise<Coords> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new LocationError('Sin permiso de ubicación. Actívalo en los ajustes del dispositivo para usar esta función.');
  try {
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    throw new LocationError('No pudimos obtener tu ubicación. Revisa que el GPS esté encendido e inténtalo otra vez.');
  }
}

/** Distancia en metros entre dos puntos (haversine). */
export function distanceMeters(a: Coords, b: Coords) {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function fmtDistance(m: number) {
  if (m < 950) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

/** Estimación gruesa en ciudad: caminando 4,8 km/h, en auto 22 km/h con un 30 % extra por el trazado de calles. */
export function estimateMinutes(m: number) {
  const road = m * 1.3;
  return { walking: Math.max(1, Math.round(road / 80)), driving: Math.max(1, Math.round(road / 367) + 2) };
}
