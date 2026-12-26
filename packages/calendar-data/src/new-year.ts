import { marchEquinox } from '@rojan/calendar-core/astronomy';
import announced from '../../../data/new-year/iran.json';

/** When a solar-hijri year begins: the moment of the March equinox, not the midnight of its first day. */
export interface NewYearMoment {
  /** Milliseconds since 1970: to the second if announced, otherwise to the minute. */
  readonly time: number;
  /** The official calendar that announced it. Without one, the moment is calculated. */
  readonly sourceId?: string;
}

const MINUTE = 60_000;

export function newYearMoment(year: number): NewYearMoment {
  const found = announced.newYears.find((item) => item.year === year);
  if (found) return { time: Date.parse(found.moment), sourceId: found.sourceId };
  // The calculation can be off by about a minute, so seconds would promise too much.
  // They are cut off as on a clock, which is also how announced times are shown without them.
  const unix = (marchEquinox(year + 621) - 2_440_587.5) * 86_400_000;
  return { time: Math.floor(unix / MINUTE) * MINUTE };
}
