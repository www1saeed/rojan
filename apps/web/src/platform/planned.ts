/** A reminder that the system shows by itself, even when the app is closed. */
export interface PlannedReminder {
  readonly eventId: string;
  readonly title: string;
  readonly body: string;
  /** Milliseconds since 1970. */
  readonly at: number;
  /** First day of the occurrence. */
  readonly day: number;
  /** For a task: the day that is ticked off, in its own time zone. */
  readonly taskDay?: string;
}

/** What the system still knows about a reminder that the user has neither tapped nor dismissed. */
export interface KnownReminder {
  readonly id: number;
  readonly eventId: unknown;
  readonly at: unknown;
  /** When it comes again, because the user has put it off. */
  readonly later?: unknown;
}

export const isWaiting = ({ later }: Pick<KnownReminder, 'later'>, now: number): boolean =>
  typeof later === 'number' && later > now;

/** The system may take a moment to show a reminder. */
const GRACE = 60_000;

/** Positive 32-bit number from everything that is shown, so that a changed reminder is a new one. */
export function plannedId({ eventId, title, body, at, day, taskDay }: PlannedReminder): number {
  let hash = 0x811c9dc5;
  for (const character of `${eventId} ${at} ${day} ${title}\n${body}${taskDay ? `\n${taskDay}` : ''}`) {
    hash = Math.imul(hash ^ character.codePointAt(0)!, 0x01000193);
  }
  return hash >>> 1;
}

/**
 * Compares what the system knows with what it should know. "wanted" has the coming reminders and
 * recent ones. Unchanged reminders are left alone, so that none is lost if it is due at this moment.
 */
export function comparePlan(
  known: readonly KnownReminder[],
  visible: ReadonlySet<number>,
  wanted: readonly PlannedReminder[],
  now: number,
  /** Adds unchanged ones as well, which replaces their alarms. */
  again = false,
) {
  const coming = new Map(wanted.filter(({ at }) => at > now).map((r) => [plannedId(r), r]));
  const recent = new Map(
    wanted.filter(({ at }) => at <= now).map((r) => [`${r.at} ${r.eventId}`, r]),
  );
  const planned = new Set(known.map(({ id }) => id));
  const past = known
    .filter(({ at }) => typeof at === 'number' && at <= now)
    .map(({ id, at, eventId, later }) => ({
      id,
      waits: isWaiting({ later }, now),
      reminder: recent.get(`${String(at)} ${String(eventId)}`),
    }));
  return {
    add: new Map([...coming].filter(([id]) => again || !planned.has(id))),
    /** Deleted or changed before they were due. */
    cancel: known
      .filter(({ id, at }) => !(typeof at === 'number' && at <= now) && !coming.has(id))
      .map(({ id }) => id),
    /** Shown or not, but for something that no longer exists or is long ago. */
    forget: past.flatMap(({ id, reminder }) => (reminder ? [] : [id])),
    /** Never shown, for example because Android had stopped the app. */
    missed: past.flatMap(({ id, reminder, waits }) =>
      reminder && !waits && reminder.at < now - GRACE && !visible.has(id) ? [reminder] : [],
    ),
  };
}
