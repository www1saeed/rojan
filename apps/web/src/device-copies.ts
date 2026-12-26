import type { DayNumber } from '@rojan/calendar-core';
import type { PersonalChange, PersonalEvent } from '@rojan/event-engine';
import { copyOf } from '@rojan/ical';
import type { Localizer } from '@rojan/localization';
import { named } from './people/titles';
import { engine } from './calendar';
import type { DeviceCalendars, DeviceCopy } from './platform/types';

export const deviceCopyOf = (event: PersonalEvent, today: DayNumber, l10n: Localizer) =>
  copyOf(engine, named(l10n, event), today);

export interface CopyUpdate {
  readonly write: readonly { readonly event: PersonalEvent; readonly calendarId: string }[];
  readonly remove: readonly DeviceCopy[];
}

/** What a change of the user's events means for their copies on the phone; undefined if nothing. */
export function copyUpdate(
  { events }: PersonalChange,
  copies: readonly DeviceCopy[],
  before: readonly PersonalEvent[],
): CopyUpdate | undefined {
  const calendars = new Map(copies.map(({ link, calendarId }) => [link, calendarId]));
  const put = events?.put ?? [];
  const known = new Set(before.map(({ id }) => id));
  // Editing one occurrence takes it out of its series and stores it as a new event.
  const series =
    put.length === 2 &&
    put.find(({ id, recurrence }) => {
      const old = before.find((event) => event.id === id)?.recurrence;
      return calendars.has(id) && old && recurrence?.removed.length === old.removed.length + 1;
    });
  const write = put.flatMap((event) => {
    const calendarId =
      calendars.get(event.id) ??
      (series && !known.has(event.id) ? calendars.get(series.id) : undefined);
    return calendarId === undefined ? [] : [{ event, calendarId }];
  });
  const remove = copies.filter(({ link }) => events?.remove?.includes(link));
  return write.length + remove.length > 0 ? { write, remove } : undefined;
}

export async function applyCopyUpdate(
  device: DeviceCalendars,
  { write, remove }: CopyUpdate,
  today: DayNumber,
  l10n: Localizer,
): Promise<void> {
  if (remove.length > 0) await device.remove(remove.map(({ link }) => link));
  for (const { event, calendarId } of write) {
    await device.write(calendarId, event.id, deviceCopyOf(event, today, l10n));
  }
}
