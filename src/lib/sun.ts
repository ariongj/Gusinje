/**
 * Where the sun stands, from the date and time (the usual low-precision
 * formulas, good to a few hundredths of a degree this century), and when it
 * clears the mountains around a place.
 */

const rad = Math.PI / 180;

/** Compass direction and height of the sun in degrees (height includes the air's bending near the horizon). */
export function sunPosition(when: Date, lat: number, lng: number): { azimuth: number; altitude: number } {
  const days = when.getTime() / 86400000 - 10957.5; // from noon UTC on 1 January 2000
  const meanLng = 280.46 + 0.9856474 * days;
  const anomaly = (357.528 + 0.9856003 * days) * rad;
  const ecliptic = (meanLng + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * rad;
  const tilt = (23.439 - 0.0000004 * days) * rad;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(ecliptic));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic));
  const sidereal = (280.46061837 + 360.98564736629 * days + lng) * rad;
  const hour = sidereal - ascension;
  const sinAlt = Math.sin(lat * rad) * Math.sin(declination) + Math.cos(lat * rad) * Math.cos(declination) * Math.cos(hour);
  const altitude = Math.asin(sinAlt) / rad;
  const azimuth = Math.atan2(-Math.sin(hour), Math.tan(declination) * Math.cos(lat * rad) - Math.sin(lat * rad) * Math.cos(hour)) / rad;
  const refraction = altitude > -1 ? 0.0167 / Math.tan((altitude + 10.3 / (altitude + 5.11)) * rad) : 0;
  return { azimuth: (azimuth + 360) % 360, altitude: altitude + refraction };
}

/** Minutes after midnight in Montenegro → a moment in time. Summer time runs from late March to late October. */
export function localTime(year: number, month: number, day: number, minutes: number): Date {
  const lastSunday = (m: number) => 31 - new Date(Date.UTC(year, m, 31)).getUTCDay();
  const summer = (month > 2 && month < 9) || (month === 2 && day >= lastSunday(2)) || (month === 9 && day < lastSunday(9));
  return new Date(Date.UTC(year, month, day, 0, minutes - (summer ? 120 : 60)));
}

/** Height of the land in a direction, from a list with one value every 2° from north. */
export function horizonAt(horizon: readonly number[], azimuth: number): number {
  const x = (((azimuth % 360) + 360) % 360) / 2;
  const i = Math.floor(x);
  const a = horizon[i % horizon.length];
  const b = horizon[(i + 1) % horizon.length];
  return a + (b - a) * (x - i);
}

export type Sunlight = {
  /** Minutes after midnight when direct sun first arrives and last leaves; null when it never does. */
  first: number | null;
  last: number | null;
  /** Minutes of direct sun in the day. */
  total: number;
};

/** Direct sun at a place over one day, given the mountains around it. A clear sky is assumed. */
export function sunlight(place: { lat: number; lng: number }, horizon: readonly number[], date: { year: number; month: number; day: number }): Sunlight {
  let first: number | null = null;
  let last: number | null = null;
  let total = 0;
  for (let m = 3 * 60; m < 23 * 60; m += 5) {
    const { azimuth, altitude } = sunPosition(localTime(date.year, date.month, date.day, m), place.lat, place.lng);
    if (altitude <= horizonAt(horizon, azimuth)) continue;
    first ??= m;
    last = m;
    total += 5;
  }
  return { first, last, total };
}
