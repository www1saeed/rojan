import type { DayNumber } from '@rojan/calendar-core';
import {
  dayToIso,
  occurrencesBetween,
  type PersonalOccurrence,
  type Task,
} from '@rojan/event-engine';
import { createLocalizer } from '@rojan/localization';
import { clampDay, engine } from './calendar';
import type { Settings } from './settings';
import { dayOf, taskEvents } from './tasks/model';
import { TEXTS } from './tasks/texts';

const MOST_TASKS = 100;
/** Of one task. A daily one goes on for two months without opening the app. */
const MOST_DAYS = 60;

/**
 * The open tasks with a day, for the widget that shows what is due. TaskWidget.java picks the day, so
 * a repeating task has its coming days as well.
 */
export interface WidgetTasks {
  readonly title: string;
  readonly empty: string;
  /** There is no room for all of them. */
  readonly more: string;
  /** What the box of an open task and that of a ticked one does, for screen readers. */
  readonly tick: string;
  readonly untick: string;
  readonly items: readonly {
    readonly id: string;
    readonly title: string;
    readonly days: readonly {
      /** The day in the zone of the task; this is what is ticked off. */
      readonly day: string;
      /** The day on which it is due here. */
      readonly on: string;
      readonly date: string;
      readonly time: string;
    }[];
  }[];
}

export function widgetTasks(
  tasks: readonly Task[],
  settings: Settings,
  today: DayNumber,
  last: DayNumber,
  zone: string,
): WidgetTasks {
  const { locale, primary } = settings;
  const l10n = createLocalizer(locale, settings.digits);
  const text = TEXTS[locale];
  const dated = tasks
    .filter(({ due, doneAt }) => due && !doneAt)
    .sort((a, b) => a.due!.localeCompare(b.due!))
    .slice(0, MOST_TASKS);
  return {
    title: text.title,
    empty: text.widgetEmpty,
    more: text.widgetMore,
    tick: text.widgetTick,
    untick: text.widgetUntick,
    items: dated.map((task) => {
      const events = taskEvents([task]);
      const start = dayOf(task)!;
      const between = (from: DayNumber, to: DayNumber) =>
        occurrencesBetween(engine, events, clampDay(from), clampDay(to), zone);
      // The open one, however late, and then those from today on.
      const found = new Map<DayNumber, PersonalOccurrence>();
      const open = between(start - 1, start + 1).filter(({ eventDay }) => eventDay === start);
      for (const occurrence of [...open, ...(task.recurrence ? between(today, last) : [])]) {
        if (found.size < MOST_DAYS) found.set(occurrence.eventDay, occurrence);
      }
      return {
        id: task.id,
        title: `\u2068${task.title}\u2069`,
        days: [...found.values()].map(({ eventDay, firstDay, time }) => ({
          day: dayToIso(engine, eventDay),
          on: dayToIso(engine, firstDay),
          date: l10n.dayAndMonth(engine.fromDayNumber(clampDay(firstDay), primary)),
          time: time ? l10n.number(time.start) : '',
        })),
      };
    }),
  };
}
