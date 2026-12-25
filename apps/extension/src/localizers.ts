import type { CalendarKind } from '@rojan/calendar-core';
import { createLocalizer, type Localizer } from '@rojan/localization';
import type { Settings } from './settings';

export interface Localizers {
  readonly l10n: Localizer;
  /** In Persian, Gregorian dates next to another main calendar have Latin digits. */
  l10nFor(calendar: CalendarKind): Localizer;
}

export function localizers(settings: Settings): Localizers {
  const { locale, digits, primary } = settings;
  const l10n = createLocalizer(locale, digits);
  const latin = createLocalizer(locale, 'latin');
  return {
    l10n,
    l10nFor: (calendar) =>
      locale === 'fa' && calendar === 'gregorian' && primary !== 'gregorian' ? latin : l10n,
  };
}
