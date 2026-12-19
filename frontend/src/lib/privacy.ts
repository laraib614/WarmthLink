/**
 * Privacy-by-design helpers for geographic coordinates.
 * Rounding to 2 decimal places limits coordinate precision to roughly 1.1 km,
 * ensuring exact residential addresses are never displayed on public maps.
 */

export const PUBLIC_PRIVACY_RADIUS_METERS = 700;

export interface ApproxCoordinate {
  lat: number;
  lng: number;
}

export function approximateCoordinates(lat: number, lng: number): ApproxCoordinate | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  const clampedLat = Math.max(-90, Math.min(90, lat));
  const clampedLng = Math.max(-180, Math.min(180, lng));

  return {
    lat: Number(clampedLat.toFixed(2)),
    lng: Number(clampedLng.toFixed(2)),
  };
}

export function formatApproxCoordinateLabel(lat: number, lng: number): string {
  const approx = approximateCoordinates(lat, lng);
  if (!approx) return "Location unavailable";
  return `~${approx.lat.toFixed(2)}, ${approx.lng.toFixed(2)} (approx. 700m zone)`;
}
