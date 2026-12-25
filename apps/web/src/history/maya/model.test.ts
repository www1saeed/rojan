import { describe, expect, it } from 'vitest';
import { engine } from '../../calendar';
import { DAYS, gregorianDate, MONTHS, mayaDate, ROUND, START } from './model';

const gregorian = (year: number, month: number, day: number) =>
  engine.toDayNumber({ calendar: 'gregorian', year, month, day });
const write = (day: number) => {
  const date = mayaDate(day);
  return `${date.count.join('.')} ${date.number} ${DAYS[date.name]} ${date.day} ${MONTHS[date.month]}`;
};

describe('mayaDate', () => {
  it('begins with 4 Ajaw 8 Kumk’u on 11 August 3114 BCE', () => {
    expect(write(START)).toBe("13.0.0.0.0 4 Ajaw 8 Kumk'u");
    expect(gregorianDate(START)).toMatchObject({ year: -3113, month: 8, day: 11 });
  });

  it('ends the 13th bak’tun on 21 December 2012', () => {
    expect(write(gregorian(2012, 12, 21))).toBe("13.0.0.0.0 4 Ajaw 3 K'ank'in");
  });

  it('agrees with the date on lintel 3 in Tikal (Kennett and others, 2013)', () => {
    const day = START + 1_390_838;
    expect(mayaDate(day).count).toEqual([9, 13, 3, 7, 18]);
    expect(gregorianDate(day)).toMatchObject({ year: 695, month: 8, day: 6 });
  });

  it('agrees with the example of the Penn Museum, which counts from two days later', () => {
    const day = gregorian(2011, 4, 28);
    expect(write(day - 2)).toBe("12.19.18.5.15 10 Men 3 Wo'");
    expect(gregorianDate(day + ROUND)).toMatchObject({ year: 2063, month: 4, day: 15 });
  });

  it('repeats day and year together only after 18980 days', () => {
    const names = (day: number) => write(day).split(' ').slice(1).join(' ');
    const first = names(START);
    for (let i = 1; i < ROUND; i += 1) expect(names(START + i)).not.toBe(first);
    expect(names(START + ROUND)).toBe(first);
  });
});

describe('gregorianDate', () => {
  it('agrees with the engine', () => {
    for (let day = gregorian(1900, 1, 1); day < gregorian(2100, 1, 1); day += 97) {
      expect(gregorianDate(day)).toEqual(engine.fromDayNumber(day, 'gregorian'));
    }
  });
});
