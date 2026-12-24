/** A reminder that the system shows by itself, even when the app is closed. */
export interface PlannedReminder {
  readonly title: string;
  readonly body: string;
  /** Milliseconds since 1970. */
  readonly at: number;
  /** First day of the occurrence. */
  readonly day: number;
}

/** Positive 32-bit number from everything that is shown, so that a changed reminder is a new one. */
export function plannedId({ title, body, at, day }: PlannedReminder): number {
  let hash = 0x811c9dc5;
  for (const character of `${at} ${day} ${title}\n${body}`) {
    hash = Math.imul(hash ^ character.codePointAt(0)!, 0x01000193);
  }
  return hash >>> 1;
}

/**
 * What has to change so that exactly the wanted reminders are planned. Unchanged ones are left
 * alone, so that none is lost if it is due at this moment.
 */
export function planDifference(
  planned: readonly number[],
  wanted: readonly PlannedReminder[],
): { cancel: number[]; add: Map<number, PlannedReminder> } {
  const add = new Map(wanted.map((reminder) => [plannedId(reminder), reminder]));
  const cancel = planned.filter((id) => !add.has(id));
  for (const id of planned) add.delete(id);
  return { cancel, add };
}
