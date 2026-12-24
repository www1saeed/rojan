import type { CalendarKind, DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import type { Category, PersonalChange, PersonalOccurrence } from '@rojan/event-engine';
import type { Localizer } from '@rojan/localization';
import { createContext, useContext } from 'react';
import type { Settings } from './settings';
import type { PersonalState } from './storage/personal-store';

export interface AppState {
  readonly l10n: Localizer;
  /** For dates of one calendar, which may be written in other digits than the rest. */
  l10nFor(calendar: CalendarKind): Localizer;
  readonly settings: Settings;
  readonly today: DayNumber;
  readonly selected: DayNumber;
  select(day: DayNumber): void;
  /** Occasions of the groups the user wants to see. */
  occasions(first: DayNumber, last?: DayNumber): EventOccurrence[];
  readonly personal: PersonalState;
  /** The user's own events that touch these days. */
  personalEvents(first: DayNumber, last?: DayNumber): PersonalOccurrence[];
  category(id: string | undefined): Category | undefined;
  /** Stores a change and offers to undo it. Resolves to false if storing failed. */
  /** A calendar file from another app that waits to be shown; null if it cannot be read. */
  readonly incoming: { readonly file: File | null } | undefined;
  incomingShown(): void;
  change(change: PersonalChange, message: string): Promise<boolean>;
  createEvent(day: DayNumber): void;
  openEvent(occurrence: PersonalOccurrence): void;
}

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const state = useContext(AppContext);
  if (!state) throw new Error('AppContext is missing');
  return state;
}
