import type { Localizer } from '@rojan/localization';
import type { Place } from '@rojan/prayer-times';

/** The chosen city, or the one at the location of the device. */
export const placeName = ({ names, near }: Place, l10n: Localizer): string =>
  (names ?? near)?.[l10n.locale] ?? l10n.text('prayer.here');
