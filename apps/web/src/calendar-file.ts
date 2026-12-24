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

export const saveCalendarFile = (data: PersonalData, today: DayNumber): void =>
  download(
    `rojan-${dayToIso(engine, today)}.ics`,
    calendarFile(data, today).text,
    'text/calendar;charset=utf-8',
  );
