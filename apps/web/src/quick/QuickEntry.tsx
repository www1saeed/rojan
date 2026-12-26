import { fromInstant } from '@rojan/event-engine';
import { Check, SquarePen, WandSparkles } from 'lucide-react';
import { useState } from 'react';
import { useMinute } from '../browser-state';
import { engine } from '../calendar';
import { useApp } from '../context';
import { buildEvent, dateFields, newDraft, type EventDraft } from '../event-draft';
import { viewerZone } from '../settings';
import { parseQuick, type QuickEntry as Entry } from './parse';
import './quick.css';

/** Enters an event in one sentence. What was understood is shown before anything is stored. */
export function QuickEntry() {
  const { l10n, l10nFor, settings, today, selected, change, createEvent } = useApp();
  const [text, setText] = useState('');
  const zone = viewerZone(settings);
  const [hours = 0, minutes = 0] = fromInstant(useMinute(), zone).time.split(':').map(Number);
  const entry = parseQuick(text, {
    today,
    minute: hours * 60 + minutes,
    calendar: settings.primary,
    weekStart: settings.weekStart,
  });
  const complete = entry.day !== undefined && entry.title !== '';

  const draft = (): EventDraft => {
    const {
      title,
      calendar,
      day = selected,
      lastDay = day,
      time,
      frequency = 'never',
      monthDay = 'date',
      weekdays = [],
    } = entry;
    const base = newDraft(day, {
      calendar,
      zone,
      number: l10n.number,
      weekStart: settings.weekStart,
    });
    return {
      ...base,
      title,
      frequency,
      monthDay,
      otherWeekdays: weekdays.filter((weekday) => weekday !== engine.weekday(day)),
      end: dateFields(lastDay, calendar, l10n.number),
      ...(time
        ? {
            allDay: false,
            startTime: time.start,
            endTime: time.end,
            end: dateFields(
              time.overnight && lastDay === day ? day + 1 : lastDay,
              calendar,
              l10n.number,
            ),
          }
        : {}),
    };
  };
  const open = () => {
    createEvent(entry.day ?? selected, draft());
    setText('');
  };
  const save = async () => {
    const built = complete
      ? buildEvent(draft(), { id: crypto.randomUUID(), now: new Date().toISOString() })
      : undefined;
    // The form explains what is missing.
    if (!built || 'problem' in built) return open();
    const { title } = built.value;
    if (await change({ events: { put: [built.value] } }, l10n.text('event.saved', { title }))) {
      setText('');
    }
  };

  return (
    <form
      className="quick"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) void save();
      }}
    >
      <label>
        <WandSparkles size={18} aria-hidden="true" />
        <span className="visually-hidden">{l10n.text('quick.label')}</span>
        <input
          dir="auto"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={300}
          placeholder={l10n.text('quick.example')}
          title={l10n.text('quick.hint')}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div role="status">
        {text.trim() !== '' && (
          <p>
            {entry.day === undefined ? (
              l10n.text('quick.noDay')
            ) : (
              <>
                <strong dir="auto">{entry.title || '…'}</strong>{' '}
                <span>{when(entry, l10nFor(entry.calendar))}</span>
              </>
            )}
          </p>
        )}
      </div>
      {text.trim() !== '' && (
        <div className="quick-actions">
          {complete && (
            <button type="submit" className="primary">
              <Check size={18} aria-hidden="true" />
              {l10n.text('quick.save')}
            </button>
          )}
          <button type="button" onClick={open}>
            <SquarePen size={18} aria-hidden="true" />
            {l10n.text('quick.edit')}
          </button>
        </div>
      )}
    </form>
  );
}

function when(
  { day, lastDay, time, frequency, weekdays, calendar }: Entry,
  l10n: ReturnType<ReturnType<typeof useApp>['l10nFor']>,
): string {
  if (day === undefined) return '';
  const date = (of: number) => l10n.date(engine.fromDayNumber(of, calendar));
  return [
    l10n.weekday(engine.weekday(day)),
    lastDay === undefined ? date(day) : `${date(day)} – ${date(lastDay)}`,
    time && l10n.number(`${time.start}–${time.end}`),
    frequency && l10n.text(`event.repeat.${frequency}`),
    weekdays?.map((weekday) => l10n.weekday(weekday)).join(l10n.text('list.separator')),
  ]
    .filter(Boolean)
    .join(l10n.text('list.separator'));
}
