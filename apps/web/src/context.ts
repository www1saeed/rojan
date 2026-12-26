import type { EventDraft } from './event-draft';
import type { CalendarKind, DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import type { Category, PersonalChange, PersonalOccurrence, Task } from '@rojan/event-engine';
import type { Localizer } from '@rojan/localization';
import { createContext, useContext, useEffect } from 'react';
import type { Settings } from './settings';
import type { PersonalState } from './storage/personal-store';

export interface AppState {
  readonly l10n: Localizer;
  /** For dates of one calendar, which may be written in other digits than the rest. */
  l10nFor(calendar: CalendarKind): Localizer;
  readonly settings: Settings;
  changeSettings(change: Partial<Settings>): void;
  readonly today: DayNumber;
  readonly selected: DayNumber;
  select(day: DayNumber): void;
  /** Occasions of the groups the user wants to see. */
  occasions(first: DayNumber, last?: DayNumber): EventOccurrence[];
  readonly personal: PersonalState;
  /** The user's own events and those of chosen calendars on the device that touch these days. */
  personalEvents(first: DayNumber, last?: DayNumber): PersonalOccurrence[];
  /** Has the events of the device loaded for these days. Use usePersonalEvents in a view. */
  needEvents(first: DayNumber, last: DayNumber): void;
  category(id: string | undefined): Category | undefined;
  /** Stores a change and offers to undo it. Resolves to false if storing failed. */
  /** A calendar file from another app that waits to be shown; null if it cannot be read. */
  readonly incoming: { readonly file: File | null } | undefined;
  incomingShown(): void;
  change(change: PersonalChange, message: string): Promise<boolean>;
  /** Opens the form for a new event, which can be filled in already. */
  createEvent(day: DayNumber, draft?: EventDraft): void;
  openEvent(occurrence: PersonalOccurrence): void;
  /** Opens the form for a task, or for a new one that can be filled in already. */
  openTask(task: Partial<Task>): void;
}

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const state = useContext(AppContext);
  if (!state) throw new Error('AppContext is missing');
  return state;
}

/** The events of the days that a view shows. */
export function usePersonalEvents(first: DayNumber, last = first): PersonalOccurrence[] {
  const { personalEvents, needEvents } = useApp();
  useEffect(() => needEvents(first, last), [needEvents, first, last]);
  return personalEvents(first, last);
}
