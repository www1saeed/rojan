import { Check, Download, Pencil, Repeat, Trash2, X } from 'lucide-react';
import { CALENDAR_KINDS, type DayNumber, type Weekday } from '@rojan/calendar-core';
import {
  FREQUENCIES,
  MISSING_DAY_POLICIES,
  type PersonalChange,
  type PersonalEvent,
  type PersonalOccurrence,
  type Problem,
} from '@rojan/event-engine';
import { EXPANDED_YEARS } from '@rojan/ical';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { platform } from '@platform';
import { asIcsFile, calendarFile } from './calendar-file';
import { useFiles } from './files';
import { useApp } from './context';
import { DateInput } from './DateInput';
import { DeviceCopy } from './DeviceCopy';
import {
  buildEvent,
  canLackDay,
  monthDayOf,
  monthPositions,
  draftOf,
  newDraft,
  startWeekday,
  withCalendar,
  withStart,
  type EventDraft,
} from './event-draft';
import { PlaceLink } from './PlaceLink';
import { ReminderFields } from './ReminderFields';
import { viewerZone } from './settings';
import { TimeInput } from './TimeInput';
import { ShareEvent } from './share/ShareEvent';

interface Props {
  /** Day of a new event. */
  day?: DayNumber;
  /** What is known about a new event already. */
  draft?: EventDraft;
  /** Chooses whether the days until an event are counted on the start page. */
  onCountdown: (id: string, shown: boolean) => void;
  /** Occurrence of an existing event. */
  occurrence?: PersonalOccurrence;
  onClose: () => void;
}

/** Creates or edits an event. For a series, it first asks what to change. */
export function EventDialog({ day, draft, occurrence, onCountdown, onClose }: Props) {
  const { l10n, change, personal, today } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const [scope, setScope] = useState<'ask' | 'one' | 'all'>(
    occurrence?.event.recurrence ? 'ask' : 'all',
  );
  const dirty = useRef(false);
  // A layout effect closes the dialog while it is still in the page, so that focus returns.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const store = async (next: PersonalChange, message: string) => {
    const stored = await change(next, message);
    if (stored) onClose();
    return stored;
  };
  const remove = (only: 'one' | 'all') => {
    if (!occurrence) return;
    const { event } = occurrence;
    const next: PersonalChange =
      only === 'one'
        ? { events: { put: [withoutStep(occurrence)] } }
        : { events: { remove: [event.id] } };
    void store(next, l10n.text('event.deleted', { title: event.title }));
  };

  const files = useFiles();
  const [exported, setExported] = useState('');
  const exportEvent = () => {
    if (!occurrence) return;
    const data = { ...personal.data, events: [occurrence.event] };
    const file = calendarFile(data, today, l10n);
    if (file.written === 0) {
      setExported(l10n.text('exchange.nothing'));
      return;
    }
    setExported(
      file.expanded > 0 ? l10n.text('exchange.expandedOne', { years: EXPANDED_YEARS }) : '',
    );
    // One event is mostly meant for somebody else.
    (files.share ?? files.save)(asIcsFile(file, today));
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="event-dialog-title"
      onCancel={(e) => {
        // Escape must not discard input; the Cancel button does.
        if (dirty.current) e.preventDefault();
      }}
      onClose={(e) => {
        // In strict mode the dialog is closed and opened again; the late event must not count.
        if (!e.currentTarget.open) onClose();
      }}
    >
      {scope === 'ask' ? (
        <div className="choices">
          <h2 id="event-dialog-title">
            <bdi>{occurrence?.event.title}</bdi>
          </h2>
          <p>{l10n.text('event.series')}</p>
          <button type="button" onClick={() => setScope('one')}>
            <Pencil size={18} aria-hidden="true" />
            {l10n.text('event.series.editOne')}
          </button>
          <button type="button" onClick={() => setScope('all')}>
            <Repeat size={18} aria-hidden="true" />
            {l10n.text('event.series.editAll')}
          </button>
          <button type="button" onClick={exportEvent}>
            <Download size={18} aria-hidden="true" />
            {l10n.text(platform.files.share ? 'event.shareFile' : 'exchange.exportOne')}
          </button>
          <p role="status" className="hint">
            {exported}
          </p>
          {occurrence && <ShareEvent event={occurrence.event} />}
          <button type="button" className="danger" onClick={() => remove('one')}>
            <Trash2 size={18} aria-hidden="true" />
            {l10n.text('event.series.deleteOne')}
          </button>
          <button type="button" className="danger" onClick={() => remove('all')}>
            <Trash2 size={18} aria-hidden="true" />
            {l10n.text('event.series.deleteAll')}
          </button>
          <button type="button" onClick={onClose}>
            {l10n.text('event.cancel')}
          </button>
        </div>
      ) : (
        <EventForm
          {...(day === undefined ? {} : { day })}
          {...(draft ? { filled: draft } : {})}
          {...(occurrence ? { occurrence } : {})}
          single={scope === 'one'}
          onEdit={() => (dirty.current = true)}
          edited={() => dirty.current}
          onSave={(next, { id, title }, counted) =>
            void store(next, l10n.text('event.saved', { title })).then((stored) => {
              if (stored) onCountdown(id, counted);
            })
          }
          onClose={onClose}
          {...(occurrence ? { onDelete: () => remove(scope) } : {})}
          {...(occurrence && !occurrence.event.recurrence ? { onExport: exportEvent } : {})}
        />
      )}
      <p role="alert" className="error">
        {files.problem}
      </p>
    </dialog>
  );
}

function withoutStep({ event, step }: PersonalOccurrence) {
  const recurrence = event.recurrence!;
  return {
    ...event,
    recurrence: { ...recurrence, removed: [...recurrence.removed, step] },
    updatedAt: new Date().toISOString(),
  };
}

function EventForm(props: {
  day?: DayNumber;
  filled?: EventDraft;
  occurrence?: PersonalOccurrence;
  /** Edit one occurrence of a series on its own. */
  single: boolean;
  onEdit: () => void;
  /** Whether that has happened. */
  edited: () => boolean;
  onSave: (change: PersonalChange, event: PersonalEvent, counted: boolean) => void;
  onDelete?: () => void;
  /** Saves the stored event, without changes made in the form. */
  onExport?: () => void;
  onClose: () => void;
}) {
  const { l10n, settings, personal, selected } = useApp();
  const { day = selected, occurrence, single, onEdit, onSave, onDelete, onExport, onClose } = props;
  const [initial] = useState<EventDraft>(() => {
    const options = {
      calendar: settings.primary,
      zone: viewerZone(settings),
      number: l10n.number,
      weekStart: settings.weekStart,
    };
    if (!occurrence) return props.filled ?? newDraft(day, options);
    return draftOf(occurrence.event, options, single ? occurrence.eventDay : undefined);
  });
  const [draft, setDraft] = useState(initial);
  const [counted, setCounted] = useState(
    () => !single && occurrence !== undefined && settings.countdowns.includes(occurrence.event.id),
  );
  const [problem, setProblem] = useState<Problem | null>(null);
  const [zones] = useState(() => [
    ...new Set([initial.zone, viewerZone(settings), ...Intl.supportedValuesOf('timeZone')]),
  ]);

  const update = (next: EventDraft) => {
    onEdit();
    setProblem(null);
    setDraft(next);
  };
  const set = (part: Partial<EventDraft>) => update({ ...draft, ...part });

  const save = () => {
    const detached = single && occurrence;
    const built = buildEvent(draft, {
      id: occurrence && !detached ? occurrence.event.id : crypto.randomUUID(),
      now: new Date().toISOString(),
      ...(occurrence && !detached ? { original: { event: occurrence.event, draft: initial } } : {}),
    });
    if ('problem' in built) {
      setProblem(built.problem);
      return;
    }
    const put = detached ? [withoutStep(occurrence), built.value] : [built.value];
    onSave({ events: { put } }, built.value, counted);
  };

  const repeats = draft.frequency !== 'never';
  return (
    <form
      className="event-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h2 id="event-dialog-title">{l10n.text(occurrence ? 'event.edit' : 'event.new')}</h2>
      <Labelled label={l10n.text('event.title')}>
        <input
          autoFocus
          dir="auto"
          value={draft.title}
          maxLength={300}
          aria-invalid={problem === 'title'}
          onChange={(e) => set({ title: e.target.value })}
        />
      </Labelled>
      <Labelled label={l10n.text('event.calendar')}>
        <select
          value={draft.calendar}
          onChange={(e) => {
            const calendar = CALENDAR_KINDS.find((c) => c === e.target.value)!;
            update(withCalendar(draft, calendar, day, l10n.number));
          }}
        >
          {CALENDAR_KINDS.map((calendar) => (
            <option key={calendar} value={calendar}>
              {l10n.text(`calendar.${calendar}`)}
            </option>
          ))}
        </select>
      </Labelled>
      <DateFieldset label={l10n.text('event.start')}>
        <DateInput
          calendar={draft.calendar}
          value={draft.start}
          invalid={problem === 'date'}
          onChange={(start) => update(withStart(draft, start, l10n.number))}
        />
      </DateFieldset>
      <DateFieldset label={l10n.text('event.end')}>
        <DateInput
          calendar={draft.calendar}
          value={draft.end}
          invalid={problem === 'date' || problem === 'end-before-start'}
          onChange={(end) => set({ end })}
        />
      </DateFieldset>
      <label className="check">
        <input
          type="checkbox"
          checked={draft.allDay}
          onChange={(e) => set({ allDay: e.target.checked })}
        />
        {l10n.text('event.allDay')}
      </label>
      {!draft.allDay && (
        <div className="fields">
          <Labelled label={l10n.text('event.startTime')}>
            <TimeInput value={draft.startTime} onChange={(startTime) => set({ startTime })} />
          </Labelled>
          <Labelled label={l10n.text('event.endTime')}>
            <TimeInput value={draft.endTime} onChange={(endTime) => set({ endTime })} />
          </Labelled>
          <Labelled label={l10n.text('event.zone')}>
            <select dir="ltr" value={draft.zone} onChange={(e) => set({ zone: e.target.value })}>
              {zones.map((zone) => (
                <option key={zone}>{zone}</option>
              ))}
            </select>
          </Labelled>
        </div>
      )}
      {!single && (
        <>
          <Labelled label={l10n.text('event.repeat')}>
            <select
              value={draft.frequency}
              onChange={(e) => set({ frequency: e.target.value as EventDraft['frequency'] })}
            >
              {(['never', ...FREQUENCIES] as const).map((frequency) => (
                <option key={frequency} value={frequency}>
                  {l10n.text(`event.repeat.${frequency}`)}
                </option>
              ))}
            </select>
          </Labelled>
          {repeats && <RepeatFields draft={draft} problem={problem} set={set} />}
        </>
      )}
      <ReminderFields draft={draft} set={set} />
      <label className="check">
        <input
          type="checkbox"
          checked={counted}
          onChange={(e) => {
            onEdit();
            setCounted(e.target.checked);
          }}
        />
        {l10n.text('countdown.choose')}
      </label>
      <Labelled label={l10n.text('event.category')}>
        <select value={draft.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
          <option value="">{l10n.text('event.category.none')}</option>
          {personal.data.categories.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </Labelled>
      <div className="with-link">
        <Labelled label={l10n.text('event.location')}>
          <input
            dir="auto"
            value={draft.location}
            maxLength={1000}
            onChange={(e) => set({ location: e.target.value })}
          />
        </Labelled>
        <PlaceLink location={draft.location} />
      </div>
      <Labelled label={l10n.text('event.description')}>
        <textarea
          dir="auto"
          rows={3}
          value={draft.description}
          maxLength={20000}
          onChange={(e) => set({ description: e.target.value })}
        />
      </Labelled>
      {occurrence && !single && <DeviceCopy event={occurrence.event} />}
      {occurrence && !occurrence.event.recurrence && (
        <ShareEvent event={occurrence.event} unsaved={props.edited} />
      )}
      <p role="alert" className="error">
        {problem && l10n.text(`problem.${problem}`)}
      </p>
      <div className="actions sticky">
        <button type="submit" className="primary">
          <Check size={18} aria-hidden="true" />
          {l10n.text('event.save')}
        </button>
        <button type="button" onClick={onClose}>
          <X size={18} aria-hidden="true" />
          {l10n.text('event.cancel')}
        </button>
        {onExport && (
          <button type="button" onClick={onExport}>
            <Download size={18} aria-hidden="true" />
            {l10n.text(platform.files.share ? 'event.shareFile' : 'exchange.exportOne')}
          </button>
        )}
        {onDelete && (
          <button type="button" className="danger" onClick={onDelete}>
            <Trash2 size={18} aria-hidden="true" />
            {l10n.text('event.delete')}
          </button>
        )}
      </div>
    </form>
  );
}

function RepeatFields(props: {
  draft: EventDraft;
  problem: Problem | null;
  set: (part: Partial<EventDraft>) => void;
}) {
  const { l10n, settings } = useApp();
  const { draft, problem, set } = props;
  const byMonth = draft.frequency === 'monthly' || draft.frequency === 'yearly';
  const first = startWeekday(draft);
  const { otherWeekdays } = draft;
  const positions = monthPositions(draft);
  return (
    <>
      {byMonth && (
        <p className="hint">
          {l10n.text('event.repeat.calendar', {
            calendar: l10n.text(`calendar.${draft.calendar}`),
          })}
        </p>
      )}
      {draft.frequency === 'weekly' && (
        <fieldset>
          <legend>{l10n.text('event.weekdays')}</legend>
          <div className="weekdays">
            {Array.from({ length: 7 }, (_, i) => ((settings.weekStart + i) % 7) as Weekday).map(
              (weekday) => (
                <label key={weekday} className="check">
                  <input
                    type="checkbox"
                    // The start decides about its own weekday.
                    disabled={weekday === first}
                    checked={weekday === first || otherWeekdays.includes(weekday)}
                    onChange={(e) =>
                      set({
                        otherWeekdays: e.target.checked
                          ? [...otherWeekdays, weekday]
                          : otherWeekdays.filter((other) => other !== weekday),
                      })
                    }
                  />
                  {l10n.weekday(weekday)}
                </label>
              ),
            )}
          </div>
        </fieldset>
      )}
      <div className="fields">
        <Labelled label={l10n.text('event.interval')}>
          <input
            inputMode="numeric"
            autoComplete="off"
            size={4}
            value={draft.interval}
            aria-invalid={problem === 'interval'}
            onChange={(e) => set({ interval: l10n.number(e.target.value) })}
          />
        </Labelled>
        {byMonth && positions.nth && (
          <Labelled label={l10n.text('event.monthDay')}>
            <select
              value={monthDayOf(draft)}
              onChange={(e) => set({ monthDay: e.target.value as EventDraft['monthDay'] })}
            >
              <option value="date">
                {l10n.text('event.monthDay.date', { day: draft.start.day })}
              </option>
              {(['nth', 'last'] as const).map((kind) => {
                const position = positions[kind];
                return (
                  position && (
                    <option key={kind} value={kind}>
                      {l10n.text(`event.monthDay.${position.nth}`, {
                        weekday: l10n.weekday(position.weekday),
                      })}
                    </option>
                  )
                );
              })}
            </select>
          </Labelled>
        )}
        {canLackDay(draft) && (
          <Labelled label={l10n.text('event.missingDay')}>
            <select
              value={draft.missingDay}
              onChange={(e) => set({ missingDay: e.target.value as EventDraft['missingDay'] })}
            >
              {MISSING_DAY_POLICIES.map((policy) => (
                <option key={policy} value={policy}>
                  {l10n.text(`event.missingDay.${policy}`)}
                </option>
              ))}
            </select>
          </Labelled>
        )}
        <Labelled label={l10n.text('event.repeatEnd')}>
          <select
            value={draft.endKind}
            onChange={(e) => set({ endKind: e.target.value as EventDraft['endKind'] })}
          >
            {(['never', 'count', 'until'] as const).map((kind) => (
              <option key={kind} value={kind}>
                {l10n.text(`event.repeatEnd.${kind}`)}
              </option>
            ))}
          </select>
        </Labelled>
        {draft.endKind === 'count' && (
          <Labelled label={l10n.text('event.count')}>
            <input
              inputMode="numeric"
              autoComplete="off"
              size={5}
              value={draft.count}
              aria-invalid={problem === 'count'}
              onChange={(e) => set({ count: l10n.number(e.target.value) })}
            />
          </Labelled>
        )}
      </div>
      {draft.endKind === 'until' && (
        <DateFieldset label={l10n.text('event.until')}>
          <DateInput
            calendar={draft.calendar}
            value={draft.until}
            invalid={problem === 'until'}
            onChange={(until) => set({ until })}
          />
        </DateFieldset>
      )}
    </>
  );
}

export const Labelled = ({ label, children }: { label: string; children: ReactNode }) => (
  <label>
    {label}
    {children}
  </label>
);

export const DateFieldset = ({ label, children }: { label: string; children: ReactNode }) => (
  <fieldset>
    <legend>{label}</legend>
    <div className="fields date-fields">{children}</div>
  </fieldset>
);
