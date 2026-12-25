/*
 * Sun and moon after Jean Meeus, Astronomical Algorithms, 2nd ed. The March equinox (chapter 27,
 * years 1000–3000) is an independent reference for the solar-hijri new year. The engine does not use
 * any of this; the tests compare both, and the app explains the calendars with it.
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
  /** Position along the equator in degrees, as sidereal time counts it. */
  rightAscension: number;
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
    rightAscension: (Math.atan2(cos(obliquity) * sin(longitude), cos(longitude)) * 180) / Math.PI,
    distance: (1.000001018 * (1 - eccentricity ** 2)) / (1 + eccentricity * cos(anomaly + center)),
  };
}

/**
 * The sun in the sky of a place, with the latitude to the north and the longitude to the east. The
 * altitude is that of its centre, without the refraction of the air.
 */
export function sunOver(
  latitude: number,
  longitude: number,
  julianDate: number,
): {
  altitude: number;
  /** Degrees since noon, from -180 to 180; the earth turns 15 degrees in an hour. */
  hourAngle: number;
  declination: number;
} {
  const { declination, rightAscension } = sunAt(julianDate);
  const sidereal = 280.46061837 + 360.98564736629 * (julianDate - 2451545);
  const angle = sidereal + longitude - rightAscension;
  const hourAngle = ((((angle + 180) % 360) + 360) % 360) - 180;
  const sine = sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle);
  return { altitude: (Math.asin(sine) * 180) / Math.PI, hourAngle, declination };
}

/** Coefficient, power of the eccentricity, and multiples of M, M', F for the new moon (chapter 49). */
const NEW_MOON_TERMS: readonly (readonly [number, number, number, number, number])[] = [
  [-0.4072, 0, 0, 1, 0],
  [0.17241, 1, 1, 0, 0],
  [0.01608, 0, 0, 2, 0],
  [0.01039, 0, 0, 0, 2],
  [0.00739, 1, -1, 1, 0],
  [-0.00514, 1, 1, 1, 0],
  [0.00208, 2, 2, 0, 0],
  [-0.00111, 0, 0, 1, -2],
  [-0.00057, 0, 0, 1, 2],
  [0.00056, 1, 1, 2, 0],
  [-0.00042, 0, 0, 3, 0],
  [0.00042, 1, 1, 0, 2],
  [0.00038, 1, 1, 0, -2],
  [-0.00024, 1, -1, 2, 0],
];

/** Average time from one new moon to the next in days. */
export const SYNODIC_MONTH = 29.530588861;
const FIRST_NEW_MOON = 2451550.09766;

/** Julian Date (universal time) of a new moon; number 0 is that of 6 January 2000. */
export function newMoon(number: number): number {
  const t = number / 1236.85;
  const eccentricity = 1 - 0.002516 * t - 0.0000074 * t ** 2;
  const sun = 2.5534 + 29.1053567 * number - 0.0000014 * t ** 2;
  const moon = 201.5643 + 385.81693528 * number + 0.0107582 * t ** 2;
  const latitude = 160.7108 + 390.67050284 * number - 0.0016118 * t ** 2;
  const periodic = NEW_MOON_TERMS.reduce(
    (total, [value, power, a, b, c]) =>
      total + value * eccentricity ** power * sin(a * sun + b * moon + c * latitude),
    -0.00017 * sin(124.7746 - 1.56375588 * number),
  );
  return (
    FIRST_NEW_MOON +
    SYNODIC_MONTH * number +
    0.00015437 * t ** 2 +
    periodic +
    0.000325 * sin(299.77 + 0.107408 * number) -
    deltaT(2000 + number / 12.3685) / 86400
  );
}

/** The last new moon at or before a Julian Date. */
export function newMoonBefore(julianDate: number): { number: number; julianDate: number } {
  let number = Math.floor((julianDate - FIRST_NEW_MOON) / SYNODIC_MONTH) + 1;
  while (newMoon(number) > julianDate) number -= 1;
  return { number, julianDate: newMoon(number) };
}

/** Coefficient and multiples of D, M, M', F for the longitude of the moon (chapter 47, shortened). */
const MOON_TERMS: readonly (readonly [number, number, number, number, number])[] = [
  [6.288774, 0, 0, 1, 0],
  [1.274027, 2, 0, -1, 0],
  [0.658314, 2, 0, 0, 0],
  [0.213618, 0, 0, 2, 0],
  [-0.185116, 0, 1, 0, 0],
  [-0.114332, 0, 0, 0, 2],
  [0.058793, 2, 0, -2, 0],
  [0.057066, 2, -1, -1, 0],
  [0.053322, 2, 0, 1, 0],
  [0.045758, 2, -1, 0, 0],
  [-0.040923, 0, 1, -1, 0],
  [-0.03472, 1, 0, 0, 0],
  [-0.030383, 0, 1, 1, 0],
  [0.015327, 2, 0, 0, -2],
];

/**
 * The angle by which the moon is ahead of the sun, in degrees: 0 at new moon, 180 at full moon.
 * Accurate to about 0.1 degrees, which the moon covers in a quarter of an hour.
 */
export function moonElongation(julianDate: number): number {
  const t = (julianDate - 2451545) / 36525;
  const d = 297.8501921 + 445267.1114034 * t;
  const m = 357.5291092 + 35999.0502909 * t;
  const moon = 134.9633964 + 477198.8675055 * t;
  const f = 93.272095 + 483202.0175233 * t;
  const longitude = MOON_TERMS.reduce(
    (total, [value, a, b, c, e]) => total + value * sin(a * d + b * m + c * moon + e * f),
    218.3164477 + 481267.88123421 * t,
  );
  const ahead = longitude - sunAt(julianDate).longitude;
  return ((ahead % 360) + 360) % 360;
}
