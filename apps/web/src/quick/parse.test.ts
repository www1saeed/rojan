import { dayToIso } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { parseQuick } from './parse';

// A Saturday, 5 Dey 1405, 10:00.
const TODAY = engine.toDayNumber({ calendar: 'gregorian', year: 2026, month: 12, day: 26 });
const read = (text: string, calendar: 'gregorian' | 'solar-hijri' = 'gregorian') => {
  const { title, day, time, frequency } = parseQuick(text, {
    today: TODAY,
    minute: 600,
    calendar,
    weekStart: calendar === 'gregorian' ? 1 : 6,
  });
  const clock = time && `${time.start}-${time.end}${time.overnight ? '+' : ''}`;
  return [title, day === undefined ? '' : dayToIso(engine, day), clock, frequency]
    .filter((part) => part !== undefined)
    .join(' | ');
};

describe('quick entry', () => {
  it.each([
    ['فردا ساعت ۵ دندانپزشک', 'دندانپزشک | 2026-12-27 | 17:00-18:00'],
    ['پس‌فردا ساعت ۹ صبح جلسه با سارا', 'جلسه با سارا | 2026-12-28 | 09:00-10:00'],
    ['امشب ساعت ۸ شام', 'شام | 2026-12-26 | 20:00-21:00'],
    ['سه شنبه ساعت ۵ و نیم عصر باشگاه', 'باشگاه | 2026-12-29 | 17:30-18:30'],
    ['سه‌شنبه هفته بعد ناهار', 'ناهار | 2027-01-05'],
    ['۱۲ فروردین پیک‌نیک', 'پیک‌نیک | 2027-04-01'],
    ['۱۴۰۵/۱۰/۱۲ آزمون', 'آزمون | 2027-01-02'],
    ['جلسه از ساعت ۱۰ تا ۱۲ دوشنبه', 'جلسه | 2026-12-28 | 10:00-12:00'],
    ['هر جمعه کوه', 'کوه | 2027-01-01 | weekly'],
    ['۳ روز دیگر تحویل پروژه', 'تحویل پروژه | 2026-12-29'],
    ['ساعت دو بعدازظهر دکتر', 'دکتر | 2026-12-26 | 14:00-15:00'],
    ['اولین دوشنبه هر ماه جلسه', 'جلسه | 2026-12-28 | monthly'],
    ['مهر خریدن کتاب', 'مهر خریدن کتاب | '],
  ])('reads Persian: %s', (text, expected) => expect(read(text, 'solar-hijri')).toBe(expected));

  it.each([
    ['Freitag 18 Uhr Essen mit Sara', 'Essen mit Sara | 2027-01-01 | 18:00-19:00'],
    ['Morgen um 5 Uhr aufstehen', 'aufstehen | 2026-12-27 | 05:00-06:00'],
    ['Zahnarzt am 12. März um 14:30', 'Zahnarzt | 2027-03-12 | 14:30-15:30'],
    ['Übermorgen Abend Kino', 'Kino | 2026-12-28'],
    ['heute Abend um 8 Kino', 'Kino | 2026-12-26 | 20:00-21:00'],
    ['Montag von 9 bis 17 Uhr Seminar', 'Seminar | 2026-12-28 | 09:00-17:00'],
    ['31.12. Silvester 22:00-2:00', 'Silvester | 2026-12-31 | 22:00-02:00+'],
    ['24.12.2027 Familie', 'Familie | 2027-12-24'],
    ['jeden Montag 8.30 Uhr Sport', 'Sport | 2026-12-28 | 08:30-09:30 | weekly'],
    ['in 2 Wochen Prüfung', 'Prüfung | 2027-01-09'],
    ['Montag morgen Abgabe', 'Abgabe | 2026-12-28'],
    ['Nächsten Dienstag Treffen für 2 Stunden um 10 Uhr', 'Treffen | 2026-12-29 | 10:00-12:00'],
    ['12 Farwardin Ausflug', 'Ausflug | 2027-04-01'],
    ['jeden ersten Montag im Monat 19 Uhr Chor', 'Chor | 2027-01-04 | 19:00-20:00 | monthly'],
    ['Buch von Anna lesen', 'Buch von Anna lesen | '],
  ])('reads German: %s', (text, expected) => expect(read(text)).toBe(expected));

  it.each([
    ['Tomorrow 6pm dinner with Sara', 'dinner with Sara | 2026-12-27 | 18:00-19:00'],
    ['Lunch on March 12 at noon', 'Lunch | 2027-03-12 | 12:00-13:00'],
    ['Meeting Friday 10 to 2', 'Meeting 10 to 2 | 2027-01-01'],
    ['Meeting Friday from 10 to 2', 'Meeting | 2027-01-01 | 10:00-14:00'],
    ['Call mum at 9', 'Call mum | 2026-12-27 | 09:00-10:00'],
    ['party 2026-12-31 at 11 pm for 3 hours', 'party | 2026-12-31 | 23:00-02:00+'],
    ['Book club last Friday of every month', 'Book club | 2027-01-29 | monthly'],
    ['First Monday blues', 'First blues | 2026-12-28'],
    ['Pay rent every month', 'Pay rent | 2026-12-26 | monthly'],
    ['Report next week', 'Report | 2027-01-02'],
    ['Friday next week team day', 'team day | 2027-01-01'],
    ['1st of April trip', 'trip | 2027-04-01'],
    ['Exam 3/4', 'Exam 3/4 | '],
    ['Read 5 books', 'Read 5 books | '],
    ['May I ask', 'May I ask | '],
    ['Flight 12 March 2030 07:15', 'Flight | 2030-03-12 | 07:15-08:15'],
    ['30 February nonsense', '30 February nonsense | '],
    ['', ' | '],
  ])('reads English: %s', (text, expected) => expect(read(text)).toBe(expected));
});
