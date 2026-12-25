import type { CalendarKind, DayNumber } from '@rojan/calendar-core';
import { createLocalizer, type Localizer } from '@rojan/localization';
import { createContext, use } from 'react';
import type { Settings } from './settings';

export interface Popup {
  readonly settings: Settings;
  /** Shows and saves other settings. */
  change(settings: Settings): void;
  readonly l10n: Localizer;
  /** In Persian, Gregorian dates next to another main calendar have Latin digits. */
  l10nFor(calendar: CalendarKind): Localizer;
  readonly today: DayNumber;
}

export function localizers(settings: Settings): Pick<Popup, 'l10n' | 'l10nFor'> {
  const { locale, digits, primary } = settings;
  const l10n = createLocalizer(locale, digits);
  const latin = createLocalizer(locale, 'latin');
  return {
    l10n,
    l10nFor: (calendar) =>
      locale === 'fa' && calendar === 'gregorian' && primary !== 'gregorian' ? latin : l10n,
  };
}

export const PopupContext = createContext<Popup | null>(null);

export function usePopup(): Popup {
  const popup = use(PopupContext);
  if (!popup) throw new Error('The popup is missing.');
  return popup;
}
