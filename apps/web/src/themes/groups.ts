/** The kinds of days with a theme, in the order that applies until the user changes it. */
export const THEME_GROUPS = [
  'mourning',
  'religious',
  'birthday',
  'persian',
  'christian',
  'national',
  'international',
] as const;
export type ThemeGroup = (typeof THEME_GROUPS)[number];

/** A stored order; groups that it does not know yet follow at the end. */
export function parseOrder(value: unknown): readonly ThemeGroup[] {
  const known = THEME_GROUPS as readonly unknown[];
  const stored = Array.isArray(value)
    ? (value.filter((group) => known.includes(group)) as ThemeGroup[])
    : [];
  return [...new Set([...stored, ...THEME_GROUPS])];
}
