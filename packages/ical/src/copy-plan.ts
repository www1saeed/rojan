import { formatUtc } from './format';
import type { CalendarRow } from './rows';

/** A row that an earlier copy has written. */
export interface KnownRow {
  readonly id: string;
  readonly key: string;
  readonly start: number;
  /** Occurrences that were changed or cancelled in the other calendar. */
  readonly exceptions: readonly { readonly id: string; readonly original: number }[];
}

/** With an ID and a row, an update; with only a row, a new one; with only an ID, a deletion. */
export interface RowChange {
  readonly id?: string;
  readonly row?: CalendarRow;
}

/**
 * How to bring a copy up to date. Rows are kept where possible, because the user may have added
 * guests or changed single occurrences in the other calendar. Single occurrences from before
 * "since" are not in the new rows, but stay.
 */
export function planCopy(
  known: readonly KnownRow[],
  rows: readonly CalendarRow[],
  since: number,
): readonly RowChange[] {
  const left = [...known].sort((a, b) => a.start - b.start);
  const changes: RowChange[] = [];
  for (const row of rows) {
    const at = left.findIndex(({ key }) => key === row.key);
    const old = at < 0 ? undefined : left.splice(at, 1)[0];
    if (!old) {
      changes.push({ row });
      continue;
    }
    // Changed occurrences make no sense without the series, or if all dates move.
    const removed = new Set(row.removed?.split(','));
    const moved = !row.rule || row.start !== old.start;
    for (const { id, original } of old.exceptions) {
      if (moved || removed.has(formatUtc(original))) changes.push({ id });
    }
    changes.push({ id: old.id, row });
  }
  const oneByOne = rows.every(({ key }) => key !== '');
  for (const { id, key, start } of left) {
    if (!(oneByOne && key !== '' && start < since)) changes.push({ id });
  }
  return changes;
}
