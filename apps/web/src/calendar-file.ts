import type { Localizer } from '@rojan/localization';
import { named } from './people/titles';
import type { DayNumber } from '@rojan/calendar-core';
import { dayToIso, type PersonalData } from '@rojan/event-engine';
import { writeCalendar, type CalendarFile } from '@rojan/ical';
import brand from '../../../config/brand.json';
import { engine } from './calendar';
import type { TextFile } from './platform/types';

export const calendarFile = (
  { events, categories }: PersonalData,
  today: DayNumber,
  l10n: Localizer,
): CalendarFile =>
  writeCalendar(
    engine,
    { events: events.map((event) => named(l10n, event)), categories },
    {
      now: Date.now(),
      today,
      productId: `-//${brand.name}//${brand.name}//EN`,
    },
  );

export const asIcsFile = ({ text }: CalendarFile, today: DayNumber): TextFile => ({
  name: `rojan-${dayToIso(engine, today)}.ics`,
  text,
  type: 'text/calendar',
});
