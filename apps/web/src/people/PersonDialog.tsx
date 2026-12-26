import { CALENDAR_KINDS, type DayNumber } from '@rojan/calendar-core';
import {
  checkEvent,
  MAX_GROUP,
  PERSON_KINDS,
  type PersonalEvent,
  type Person,
  type Problem,
} from '@rojan/event-engine';
import { Check, Trash2, X } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { engine } from '../calendar';
import { Choice } from '../Choice';
import { useApp } from '../context';
import { DateInput } from '../DateInput';
import { DeviceCopy } from '../DeviceCopy';
import {
  buildEvent,
  canLackDay,
  draftOf,
  newDraft,
  newReminder,
  tryReadDate,
  withCalendar,
  type EventDraft,
} from '../event-draft';
import { DateFieldset, Labelled } from '../RepeatFields';
import { askForReminders } from '../notification-state';
import { ReminderFields } from '../ReminderFields';
import { useScience } from '../science/use-science';
import { viewerZone } from '../settings';
import { groupsOf, isKnownGroup, KNOWN_GROUPS } from './model';
import { groupNamed, TEXTS } from './texts';
import { named } from './titles';
import { ShareEvent } from '../share/ShareEvent';

/** No name of a group begins with a space. */
const NEW = ' new';
const POLICIES = ['last-valid-day', 'next-valid-day'] as const;

/** The last year that has the day, for a date whose year nobody knows. */
function withoutYear(draft: EventDraft, today: DayNumber): EventDraft {
  const { year } = engine.fromDayNumber(today, draft.calendar);
  // A leap day comes back after eight years at most.
  for (let back = 0; back <= 8; back += 1) {
    const start = { ...draft.start, year: String(year - back) };
    const day = tryReadDate(start, draft.calendar);
    if (day !== undefined && day <= today) return { ...draft, start, end: start };
  }
  return draft;
}

/** Adds or changes a birthday or an anniversary. */
export function PersonDialog(props: {
  event?: PersonalEvent;
  /** The group that a new one gets. */
  group?: string;
  onClose: () => void;
}) {
  const { event, onClose } = props;
  const { settings, personal, today, change } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const ref = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  // A layout effect closes the dialog while it is still in the page, so that focus returns.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const [initial] = useState<EventDraft>(() => {
    const options = {
      calendar: settings.primary,
      zone: viewerZone(settings),
      number: l10n.number,
      weekStart: settings.weekStart,
    };
    if (event) return draftOf(event, options);
    const draft = newDraft(today, options);
    const start = { ...draft.start, day: '', year: '' };
    return { ...draft, start, end: start, frequency: 'yearly', reminders: [newReminder()] };
  });
  const [draft, setDraft] = useState(initial);
  const [kind, setKind] = useState<Person['kind']>(event?.person?.kind ?? 'birthday');
  const [known, setKnown] = useState(event?.person?.yearKnown ?? true);
  const [group, setGroup] = useState(event ? (event.person?.group ?? '') : (props.group ?? ''));
  const [newGroup, setNewGroup] = useState('');
  const [problem, setProblem] = useState<Problem | 'future' | null>(null);
  const edited = <T,>(set: (value: T) => void) => {
    return (value: T) => {
      dirty.current = true;
      setProblem(null);
      set(value);
    };
  };
  const set = (part: Partial<EventDraft>) => edited(setDraft)({ ...draft, ...part });

  const save = async () => {
    const complete = known ? { ...draft, end: draft.start } : withoutYear(draft, today);
    const day = tryReadDate(complete.start, complete.calendar);
    if (kind === 'birthday' && day !== undefined && day > today) {
      setProblem('future');
      return;
    }
    const built = buildEvent(complete, {
      id: event?.id ?? crypto.randomUUID(),
      now: new Date().toISOString(),
      ...(event ? { original: { event, draft: initial } } : {}),
    });
    const chosen = group === NEW ? groupNamed(newGroup) : group;
    const checked =
      'problem' in built
        ? built
        : checkEvent(engine, {
            ...built.value,
            person: { kind, yearKnown: known, ...(chosen ? { group: chosen } : {}) },
          });
    if ('problem' in checked) {
      setProblem(checked.problem);
      return;
    }
    const { value } = checked;
    const { title } = named(l10n, value);
    if (await change({ events: { put: [value] } }, l10n.text('event.saved', { title }))) {
      askForReminders([value]);
      onClose();
    }
  };
  const remove = async () => {
    if (!event) return;
    const { title } = named(l10n, event);
    if (await change({ events: { remove: [event.id] } }, l10n.text('event.deleted', { title }))) {
      onClose();
    }
  };

  const groups = [
    '',
    ...new Set([...KNOWN_GROUPS, ...groupsOf(personal.data.events), ...(group ? [group] : [])]),
  ];
  return (
    <dialog
      ref={ref}
      aria-labelledby="person-title"
      onCancel={(e) => {
        // Escape must not discard input; the Cancel button does.
        if (dirty.current) e.preventDefault();
      }}
      onClose={(e) => {
        // In strict mode the dialog is closed and opened again; the late event must not count.
        if (!e.currentTarget.open) onClose();
      }}
    >
      <form
        className="event-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <h2 id="person-title">{text(event ? 'edit' : 'add')}</h2>
        <Labelled label={text(`name.${kind}`)}>
          <input
            autoFocus
            dir="auto"
            value={draft.title}
            maxLength={300}
            aria-invalid={problem === 'title'}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Labelled>
        <Choice
          label={text('kind')}
          value={kind}
          options={PERSON_KINDS}
          name={(option) => text(`kind.${option}`)}
          onChange={edited(setKind)}
        />
        <Choice
          label={text('group.label')}
          value={group}
          options={[...groups, NEW]}
          name={(option) =>
            option === NEW
              ? text('group.new')
              : option === ''
                ? text('group.none')
                : isKnownGroup(option)
                  ? text(`group.${option}`)
                  : option
          }
          onChange={edited(setGroup)}
        />
        {group === NEW && (
          <Labelled label={text('group.name')}>
            <input
              dir="auto"
              value={newGroup}
              maxLength={MAX_GROUP}
              onChange={(e) => edited(setNewGroup)(e.target.value)}
            />
          </Labelled>
        )}
        <Choice
          label={l10n.text('event.calendar')}
          value={draft.calendar}
          options={CALENDAR_KINDS}
          name={(option) => l10n.text(`calendar.${option}`)}
          onChange={(calendar) => {
            const complete = tryReadDate(draft.start, draft.calendar) !== undefined;
            const next = withCalendar(draft, calendar, today, l10n.number);
            // What is not a date yet stays as it was typed.
            edited(setDraft)(complete ? next : { ...draft, calendar });
          }}
        />
        <DateFieldset label={text('date')}>
          <DateInput
            calendar={draft.calendar}
            value={draft.start}
            withYear={known}
            invalid={problem === 'date' || problem === 'future'}
            onChange={(start) => set({ start, end: start })}
          />
        </DateFieldset>
        <label className="check">
          <input
            type="checkbox"
            checked={known}
            onChange={(e) => {
              edited(setKnown)(e.target.checked);
              if (!e.target.checked || event?.person?.yearKnown === false) {
                set({ start: { ...draft.start, year: '' } });
              }
            }}
          />
          {text('known')}
        </label>
        {!known && <p className="hint">{text('known.hint')}</p>}
        {canLackDay(draft) && (
          <Choice
            label={text('missing')}
            value={draft.missingDay === 'next-valid-day' ? 'next-valid-day' : 'last-valid-day'}
            options={POLICIES}
            name={(option) => l10n.text(`event.missingDay.${option}`)}
            onChange={(missingDay) => set({ missingDay })}
          />
        )}
        <ReminderFields draft={draft} set={set} />
        <Labelled label={l10n.text('event.description')}>
          <textarea
            dir="auto"
            rows={2}
            value={draft.description}
            maxLength={20000}
            onChange={(e) => set({ description: e.target.value })}
          />
        </Labelled>
        {event && <DeviceCopy event={event} />}
        {event && <ShareEvent event={event} unsaved={() => dirty.current} />}
        <p role="alert" className="error">
          {problem === 'future'
            ? text('problem.future')
            : problem && l10n.text(`problem.${problem}`)}
        </p>
        <div className="actions sticky">
          <button type="submit" className="primary">
            <Check size={18} aria-hidden="true" />
            {text('save')}
          </button>
          <button type="button" onClick={onClose}>
            <X size={18} aria-hidden="true" />
            {l10n.text('event.cancel')}
          </button>
          {event && (
            <button type="button" className="danger" onClick={() => void remove()}>
              <Trash2 size={18} aria-hidden="true" />
              {text('delete')}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
