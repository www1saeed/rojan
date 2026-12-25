/*
 * March equinox after Jean Meeus, Astronomical Algorithms, 2nd ed., chapter 27 (years 1000–3000).
 * This is an independent reference for the solar-hijri new year; the engine does not use it. The
 * tests compare both, and the app explains the rule with it.
 */
const TERMS: readonly (readonly [number, number, number])[] = [
  [485, 324.96, 1934.136],
  [203, 337.23, 32964.467],
  [199, 342.08, 20.186],
  [182, 27.85, 445267.112],
  [156, 73.14, 45036.886],
  [136, 171.52, 22518.443],
  [77, 222.54, 65928.934],
  [74, 296.72, 3034.906],
  [70, 243.58, 9037.513],
  [58, 119.81, 33718.147],
  [52, 297.17, 150.678],
  [50, 21.02, 2281.226],
  [45, 247.54, 29929.562],
  [44, 325.15, 31555.956],
  [29, 60.93, 4443.417],
  [18, 155.12, 67555.328],
  [17, 288.79, 4562.452],
  [16, 198.04, 62894.029],
  [14, 199.76, 31436.921],
  [12, 95.39, 14577.848],
  [12, 287.11, 31931.756],
  [12, 320.81, 34777.259],
  [9, 227.73, 1222.114],
  [8, 15.45, 16859.074],
];
const cos = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

/** Approximate difference between dynamical and universal time in seconds. */
function deltaT(year: number): number {
  if (year < 1900) return 5;
  if (year < 1950) return 20;
  if (year < 2000) return 50;
  return 63 + 0.55 * (year - 2000);
}

/** Julian Date (universal time) of the March equinox of a gregorian year. */
export function marchEquinox(year: number): number {
  const y = (year - 2000) / 1000;
  const mean =
    2451623.80984 + 365242.37404 * y + 0.05169 * y ** 2 - 0.00411 * y ** 3 - 0.00057 * y ** 4;
  const t = (mean - 2451545) / 36525;
  const w = 35999.373 * t - 2.47;
  const lambda = 1 + 0.0334 * cos(w) + 0.0007 * cos(2 * w);
  const sum = TERMS.reduce((total, [a, b, c]) => total + a * cos(b + c * t), 0);
  return mean + (0.00001 * sum) / lambda - deltaT(year) / 86400;
}

/**
 * Day number of 1 Farvardin by the official rule, with the distance of the equinox to the deciding
 * noon in minutes. Noon refers to the Iranian standard meridian, 52.5° E.
 */
export function astronomicalNowruz(gregorianYear: number): { day: number; margin: number } {
  // A Julian Date is a whole number at noon, so shifting by the offset puts local noon there.
  const local = marchEquinox(gregorianYear) + 3.5 / 24;
  return { day: Math.ceil(local), margin: Math.abs(local - Math.round(local)) * 1440 };
}

const sin = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);

/**
 * The sun as seen from the earth at a Julian Date, after Meeus, chapter 25 (low accuracy, about
 * 0.01 degrees). The difference between dynamical and universal time does not matter here.
 */
export function sunAt(julianDate: number): {
  /** Ecliptic longitude in degrees, 0 at the March equinox. */
  longitude: number;
  /** Latitude at which the sun is overhead. */
  declination: number;
  /** In astronomical units. */
  distance: number;
} {
  const t = (julianDate - 2451545) / 36525;
  const mean = 280.46646 + 36000.76983 * t + 0.0003032 * t ** 2;
  const anomaly = 357.52911 + 35999.05029 * t - 0.0001537 * t ** 2;
  const eccentricity = 0.016708634 - 0.000042037 * t;
  const center =
    (1.914602 - 0.004817 * t) * sin(anomaly) +
    (0.019993 - 0.000101 * t) * sin(2 * anomaly) +
    0.000289 * sin(3 * anomaly);
  const node = 125.04 - 1934.136 * t;
  const longitude = mean + center - 0.00569 - 0.00478 * sin(node);
  const obliquity = 23.439291 - 0.0130042 * t + 0.00256 * cos(node);
  return {
    longitude: ((longitude % 360) + 360) % 360,
    declination: (Math.asin(sin(obliquity) * sin(longitude)) * 180) / Math.PI,
    distance: (1.000001018 * (1 - eccentricity ** 2)) / (1 + eccentricity * cos(anomaly + center)),
  };
}
