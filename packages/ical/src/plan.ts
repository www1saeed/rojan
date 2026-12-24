import type { CalendarEngine } from '@rojan/calendar-core';
import {
  CATEGORY_COLORS,
  checkEvent,
  type Category,
  type PersonalChange,
  type PersonalData,
  type PersonalEvent,
} from '@rojan/event-engine';
import type { ReadCalendar, ReadEvent } from './read';
import { OCCURRENCE_UID } from './write';

export interface ImportPlan {
  readonly change: PersonalChange;
  readonly added: number;
  readonly changed: number;
  /** Events that are already here, unchanged or in a newer version. */
  readonly kept: number;
}

const contents = (event: PersonalEvent): string =>
  JSON.stringify({ ...event, createdAt: '', updatedAt: '' });

/**
 * What an import would do. It deletes nothing. The UID of an event is its ID, so importing a file
 * again changes only what changed there and was not edited here since.
 */
export function planImport(
  engine: CalendarEngine,
  current: PersonalData,
  { events }: ReadCalendar,
  newId: () => string,
): ImportPlan {
  const existing = new Map(current.events.map((event) => [event.id, event]));
  const categories = new Map(
    current.categories.map((category) => [category.name.toLowerCase(), category]),
  );
  const newCategories: Category[] = [];
  const categoryId = (name: string): string => {
    const key = name.trim().toLowerCase();
    let category = categories.get(key);
    if (!category) {
      const color = CATEGORY_COLORS[categories.size % CATEGORY_COLORS.length]!;
      category = { id: newId(), name: name.trim(), color };
      categories.set(key, category);
      newCategories.push(category);
    }
    return category.id;
  };

  const put = new Map<string, PersonalEvent>();
  let changed = 0;
  let kept = 0;
  /** Whether the version here stays. */
  const isNewerHere = ({ event, undated }: ReadEvent, own: PersonalEvent): boolean =>
    // Without a date in the file, only an event that nobody edited since its import may change.
    undated ? own.updatedAt !== own.createdAt : own.updatedAt >= event.updatedAt;
  /** Whether a changed occurrence would appear next to the original one of a series that stays. */
  const isDuplicate = ({ replaces }: ReadEvent): boolean => {
    const series = replaces && (put.get(replaces.seriesId) ?? existing.get(replaces.seriesId));
    return series !== undefined && !series.recurrence?.removed.includes(replaces!.step);
  };
  for (const read of events) {
    const { id } = read.event;
    const own = existing.get(id);
    // Rojan wrote this occurrence out of a series that is still here.
    const [, seriesId] = OCCURRENCE_UID.exec(id) ?? [];
    if (
      (seriesId && existing.has(seriesId)) ||
      (own ? isNewerHere(read, own) : isDuplicate(read))
    ) {
      kept += 1;
      continue;
    }
    // The check also puts the fields into their fixed order, which the comparison needs.
    const checked = checkEvent(engine, {
      ...read.event,
      ...(own && !read.undated ? { createdAt: own.createdAt } : {}),
      ...(read.category ? { categoryId: categoryId(read.category) } : {}),
    });
    if ('problem' in checked) throw new Error(`Unexpected problem: ${checked.problem}`);
    if (own && contents(own) === contents(checked.value)) {
      kept += 1;
      continue;
    }
    if (own) changed += 1;
    put.set(id, checked.value);
  }
  return {
    change: { events: { put: [...put.values()] }, categories: { put: newCategories } },
    added: put.size - changed,
    changed,
    kept,
  };
}
