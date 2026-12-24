import type { CalendarEngine } from '@rojan/calendar-core';
import {
  CATEGORY_COLORS,
  checkEvent,
  type Category,
  type PersonalChange,
  type PersonalData,
  type PersonalEvent,
} from '@rojan/event-engine';
import type { ReadCalendar } from './read';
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

  const put: PersonalEvent[] = [];
  let changed = 0;
  let kept = 0;
  for (const read of events) {
    const { id, updatedAt } = read.event;
    const own = existing.get(id);
    // Rojan wrote this occurrence out of a series that is still here.
    const [, seriesId] = OCCURRENCE_UID.exec(id) ?? [];
    if ((seriesId && existing.has(seriesId)) || (own && own.updatedAt >= updatedAt)) {
      kept += 1;
      continue;
    }
    // The check also puts the fields into their fixed order, which the comparison needs.
    const checked = checkEvent(engine, {
      ...read.event,
      ...(own ? { createdAt: own.createdAt } : {}),
      ...(read.category ? { categoryId: categoryId(read.category) } : {}),
    });
    if ('problem' in checked) throw new Error(`Unexpected problem: ${checked.problem}`);
    if (own && contents(own) === contents(checked.value)) {
      kept += 1;
      continue;
    }
    if (own) changed += 1;
    put.push(checked.value);
  }
  return {
    change: { events: { put }, categories: { put: newCategories } },
    added: put.length - changed,
    changed,
    kept,
  };
}
