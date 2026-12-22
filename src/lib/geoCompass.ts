export interface CardinalDirectionInfo {
  ar: string;
  en: string;
  shortAr: string;
}

/**
 * Computes great-circle distance in kilometers using the Haversine formula.
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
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

/**
 * Computes initial forward azimuth (bearing) in degrees [0..360) from point 1 to point 2.
 */
export function calculateBearingDegrees(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const brng = toDeg(Math.atan2(y, x));
  return (brng + 360) % 360;
}

export function getArabicCardinalDirection(deg: number): CardinalDirectionInfo {
  const normalized = ((deg % 360) + 360) % 360;
  const sectors: CardinalDirectionInfo[] = [
    { ar: 'شمال', en: 'N', shortAr: 'ش' },
    { ar: 'شمال شرق', en: 'NE', shortAr: 'ش.ق' },
    { ar: 'شرق', en: 'E', shortAr: 'ق' },
    { ar: 'جنوب شرق', en: 'SE', shortAr: 'ج.ق' },
    { ar: 'جنوب', en: 'S', shortAr: 'ج' },
    { ar: 'جنوب غرب', en: 'SW', shortAr: 'ج.غ' },
    { ar: 'غرب', en: 'W', shortAr: 'غ' },
    { ar: 'شمال غرب', en: 'NW', shortAr: 'ش.غ' },
  ];
  const index = Math.round(normalized / 45) % 8;
  return sectors[index];
}

export function formatDistanceLabel(km: number, lang: 'ar' | 'en'): string {
  if (km < 1) {
    const meters = Math.max(10, Math.round(km * 1000));
    return lang === 'ar' ? `${meters} م` : `${meters} m`;
  }
  const rounded = km < 10 ? km.toFixed(1) : Math.round(km).toString();
  return lang === 'ar' ? `${rounded} كم` : `${rounded} km`;
}
