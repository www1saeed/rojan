import type { CalendarRow, EventCopy } from './rows';

/** A row that an earlier copy has written. */
export interface KnownRow {
  readonly id: string;
  readonly key: string;
  readonly start: number;
  /** Occurrences of a series that were changed or cancelled in the other calendar. */
  readonly exceptions: readonly { readonly id: string; readonly original: number }[];
}

/** With an ID and a row, an update; with only a row, a new one; with only an ID, a deletion. */
export interface RowChange {
  readonly id?: string;
  readonly row?: CalendarRow;
  /** Leaves the date and the time as they are in the other calendar. */
  readonly keepTime?: boolean;
}

/** Start of each occurrence that the last copy has written on its own, by key. */
export type Written = Readonly<Record<string, number>>;

/**
 * How to bring a copy up to date. Rows are kept where possible, because the user may have added
 * guests in the other calendar. Occurrences that were moved or deleted there stay so. This needs
 * "written"; without it, they are written again.
 */
export function planCopy(
  known: readonly KnownRow[],
  { rows, since, occursAt }: EventCopy,
  written: Written = {},
): readonly RowChange[] {
  const left = [...known].sort((a, b) => a.start - b.start);
  const changes: RowChange[] = [];
  for (const row of rows) {
    const before = row.key === '' ? undefined : written[row.key];
    const at = left.findIndex(({ key }) => key === row.key);
    const old = at < 0 ? undefined : left.splice(at, 1)[0];
    if (!old) {
      const deleted = before !== undefined && known.length > 0;
      if (!deleted) changes.push({ row });
      continue;
    }
    // Changed occurrences make no sense without their series, or if all dates move.
    const other = !row.rule || row.start !== old.start;
    for (const { id, original } of old.exceptions) {
      if (other || !occursAt(original)) changes.push({ id });
    }
    const moved = before !== undefined && old.start !== before && row.start === before;
    changes.push({ id: old.id, row, ...(moved && { keepTime: true }) });
  }
  const oneByOne = rows.every(({ key }) => key !== '');
  for (const { id, key, start } of left) {
    // Earlier occurrences are not in the new rows, but stay.
    if (!(oneByOne && key !== '' && start < since)) changes.push({ id });
  }
  return changes;
}

export const writtenBy = ({ rows }: EventCopy): Written =>
  Object.fromEntries(rows.filter(({ key }) => key !== '').map(({ key, start }) => [key, start]));
