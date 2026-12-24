import { CalendarDataError } from './errors';
import { gregorianToDayNumber } from './gregorian';
import type { CivilDate, DateStatus, DayNumber, LunarMonthRecord } from './types';

/** Day number of 1 Muharram of year 1 in the tabular calendar with the civil epoch. */
const EPOCH = 1948440;
const MEAN_MONTH = 29.530589;

const monthIndex = (year: number, month: number): number => (year - 1) * 12 + month - 1;

/**
 * Tabular (arithmetical) lunar calendar with leap years 2, 5, 7, 10, 13, 16, 18, 21, 24, 26 and 29
 * of a 30-year cycle. It is a fallback only and can differ from the official Iranian date by a day
 * or two.
 */
function tabularMonthStart(index: number): DayNumber {
  const year = Math.floor(index / 12) + 1;
  const month = index - (year - 1) * 12;
  return EPOCH + (year - 1) * 354 + Math.floor((11 * year + 3) / 30) + Math.ceil(29.5 * month);
}

export interface LunarDate extends CivilDate {
  readonly status: DateStatus;
  readonly sourceId?: string;
}

export interface LunarHijriCalendar {
  monthLength(year: number, month: number): number;
  toDayNumber(date: CivilDate): DayNumber;
  fromDayNumber(dayNumber: DayNumber): LunarDate;
}

/**
 * Builds the lunar calendar for the "iran" policy: announced months take precedence, every other
 * month is calculated and labelled as such.
 *
 * Calculated months next to an announced one are moved by the smallest amount that keeps every
 * month 29 or 30 days long. Otherwise days would be skipped or counted twice at the seam. The moved
 * months stay "calculated".
 */
export function createLunarHijriCalendar(
  records: readonly LunarMonthRecord[] = [],
): LunarHijriCalendar {
  const announced = new Map<number, LunarMonthRecord>();
  /** Month starts fixed by the records: the start of each month and of the one that follows. */
  const fixed = new Map<number, DayNumber>();
  const adjusted = new Map<number, DayNumber>();

  const fix = (index: number, start: DayNumber, record: LunarMonthRecord): void => {
    const known = fixed.get(index);
    if (known !== undefined && known !== start) {
      throw new CalendarDataError(
        `Lunar month ${record.year}/${record.month} contradicts a neighbouring record`,
      );
    }
    fixed.set(index, start);
  };

  for (const record of records) {
    const index = monthIndex(record.year, record.month);
    if (announced.has(index)) {
      throw new CalendarDataError(`Duplicate lunar month ${record.year}/${record.month}`);
    }
    announced.set(index, record);
    const start = gregorianToDayNumber(record.start);
    fix(index, start, record);
    fix(index + 1, start + record.length, record);
  }

  const start = (index: number): DayNumber =>
    fixed.get(index) ?? adjusted.get(index) ?? tabularMonthStart(index);

  const anchors = [...fixed.keys()].sort((a, b) => a - b);
  for (const direction of [1, -1] as const) {
    for (const anchor of anchors) {
      for (let index = anchor + direction; !fixed.has(index); index += direction) {
        const previous = start(index - direction);
        const current = start(index);
        const distance = Math.min(30, Math.max(29, (current - previous) * direction));
        const next = previous + distance * direction;
        if (next === current) break;
        adjusted.set(index, next);
      }
    }
  }
  for (const index of [...fixed.keys(), ...adjusted.keys()]) {
    for (const i of [index - 1, index]) {
      const length = start(i + 1) - start(i);
      if (length !== 29 && length !== 30) {
        throw new CalendarDataError(`Lunar month records force a month of ${length} days`);
      }
    }
  }

  return {
    monthLength(year, month) {
      const index = monthIndex(year, month);
      return start(index + 1) - start(index);
    },
    toDayNumber({ year, month, day }) {
      return start(monthIndex(year, month)) + day - 1;
    },
    fromDayNumber(dayNumber) {
      let index = Math.floor((dayNumber - EPOCH) / MEAN_MONTH);
      while (start(index) > dayNumber) index -= 1;
      while (start(index + 1) <= dayNumber) index += 1;
      const year = Math.floor(index / 12) + 1;
      const record = announced.get(index);
      return {
        year,
        month: index - (year - 1) * 12 + 1,
        day: dayNumber - start(index) + 1,
        ...(record
          ? { status: record.status, sourceId: record.sourceId }
          : { status: 'calculated' as const }),
      };
    },
  };
}
