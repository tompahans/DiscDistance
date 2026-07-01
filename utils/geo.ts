/**
 * Calculates the geodetic distance between two coordinates using the Haversine formula.
 * Returns the distance in meters.
 */
export function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Radius of the Earth in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Formats a distance in meters to feet or meters with units.
 */
export function formatDistance(meters: number, unit: 'ft' | 'm'): string {
  if (unit === 'ft') {
    const feet = meters * 3.28084;
    return `${Math.round(feet)} ft`;
  }
  return `${meters.toFixed(1)} m`;
}

export interface AccuracyConfig {
  bg: string;
  text: string;
  border: string;
  label: string;
}

/**
 * Returns Tailwind class styling and readable quality descriptions for a given GPS accuracy in meters.
 */
export function getAccuracyColor(accuracyMeters: number): AccuracyConfig {
  if (accuracyMeters <= 5) {
    return {
      bg: 'bg-emerald-500/10 dark:bg-emerald-500/20',
      text: 'text-emerald-600 dark:text-emerald-400',
      border: 'border-emerald-500/20 dark:border-emerald-500/30',
      label: 'Excellent (±' + formatDistance(accuracyMeters, 'ft') + ')',
    };
  } else if (accuracyMeters <= 15) {
    return {
      bg: 'bg-amber-500/10 dark:bg-amber-500/20',
      text: 'text-amber-600 dark:text-amber-400',
      border: 'border-amber-500/20 dark:border-amber-500/30',
      label: 'Good (±' + formatDistance(accuracyMeters, 'ft') + ')',
    };
  } else {
    return {
      bg: 'bg-rose-500/10 dark:bg-rose-500/20',
      text: 'text-rose-600 dark:text-rose-400',
      border: 'border-rose-500/20 dark:border-rose-500/30',
      label: 'Poor (±' + formatDistance(accuracyMeters, 'ft') + ')',
    };
  }
}
