import type { DayNumber } from '@rojan/calendar-core';
import { createContext, use } from 'react';
import type { Localizers } from './localizers';
import type { Settings } from './settings';

export interface Popup extends Localizers {
  readonly settings: Settings;
  /** Shows and saves other settings. */
  change(settings: Settings): void;
  readonly today: DayNumber;
}

export const PopupContext = createContext<Popup | null>(null);

export function usePopup(): Popup {
  const popup = use(PopupContext);
  if (!popup) throw new Error('The popup is missing.');
  return popup;
}
