import { useScience } from '../science/use-science';
import type { Period } from './model';
import { TEXTS } from './texts';

/** The texts of the tools that calculate with dates. */
export function useDates() {
  const found = useScience(TEXTS);
  const { l10n, text } = found;
  /** "36 years, 2 months, 5 days", without what is zero. */
  const period = (value: Partial<Period & { weeks: number }>): string => {
    const all = (['years', 'months', 'weeks', 'days'] as const).map(
      (unit) => [unit, value[unit] ?? 0] as const,
    );
    const parts = all.filter(([, n]) => n > 0);
    return (parts.length > 0 ? parts : ([['days', 0]] as const))
      .map(([unit, n]) => text(n === 1 ? `${unit}.1` : `${unit}.n`, { n }))
      .join(l10n.text('list.separator'));
  };
  return { ...found, period };
}
