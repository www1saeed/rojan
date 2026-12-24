import type { DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import type { Localizer } from '@rojan/localization';
import { createContext, useContext } from 'react';
import type { Settings } from './settings';

export interface AppState {
  readonly l10n: Localizer;
  readonly settings: Settings;
  readonly today: DayNumber;
  readonly selected: DayNumber;
  select(day: DayNumber): void;
  /** Occasions of the categories the user wants to see. */
  occasions(first: DayNumber, last?: DayNumber): EventOccurrence[];
}

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const state = useContext(AppContext);
  if (!state) throw new Error('AppContext is missing');
  return state;
}
