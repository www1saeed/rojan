import type { DayNumber } from '@rojan/calendar-core';
import { dayToIso, type PersonalData } from '@rojan/event-engine';
import { writeCalendar, type CalendarFile } from '@rojan/ical';
import brand from '../../../config/brand.json';
import { engine } from './calendar';
import { download } from './download';

export const calendarFile = (data: PersonalData, today: DayNumber): CalendarFile =>
  writeCalendar(engine, data, {
    now: Date.now(),
    today,
    productId: `-//${brand.name}//${brand.name}//EN`,
  });

/** Offers the file for download, unless it would be empty. */
export function saveCalendarFile(data: PersonalData, today: DayNumber): CalendarFile {
  const file = calendarFile(data, today);
  if (file.written > 0) {
    download(`rojan-${dayToIso(engine, today)}.ics`, file.text, 'text/calendar;charset=utf-8');
  }
  return file;
}
