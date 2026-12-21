import type { Position } from '../store/db';

/** Afstand in meters tussen twee posities (haversine) */
export function distanceMeters(a: Position, b: Position): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** Kunnen deze twee metingen van dezelfde plek zijn, gezien hun onnauwkeurigheid? */
export function samePlace(a: Position, b: Position): boolean {
  return distanceMeters(a, b) <= a.accuracy + b.accuracy;
}
