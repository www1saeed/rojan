import { dayToIso, fromInstant } from '@rojan/event-engine';
import { CalendarPlus, ListPlus, X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { engine } from '../calendar';
import { useApp } from '../context';
import { draftFrom, whenOf } from '../quick/draft';
import { useScience } from '../science/use-science';
import { viewerZone } from '../settings';
import { ruleOf } from '../tasks/model';
import './into.css';
import { readShared } from './read';
import type { SharedText } from './shared';
import { TEXTS } from './texts';

/** Shows a text from another app and asks what it should become. */
export function ReceivedDialog({ shared, onClose }: { shared: SharedText; onClose: () => void }) {
  const { l10nFor, settings, today, createEvent, openTask } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const zone = viewerZone(settings);
  const [{ entry, notes }] = useState(() => {
    const [hours = 0, minutes = 0] = fromInstant(Date.now(), zone).time.split(':').map(Number);
    return readShared(shared, {
      today,
      minute: hours * 60 + minutes,
      calendar: settings.primary,
      weekStart: settings.weekStart,
    });
  });
  const { title, day, time } = entry;

  const asEvent = () => {
    onClose();
    const draft = draftFrom(entry, today, settings, l10n.number);
    createEvent(day ?? today, { ...draft, description: notes });
  };
  const asTask = () => {
    onClose();
    const recurrence = day === undefined ? undefined : ruleOf(entry, day, settings);
    openTask({
      title,
      ...(notes ? { notes } : {}),
      ...(day === undefined ? {} : { due: dayToIso(engine, day) }),
      ...(day !== undefined && time ? { time: { at: time.start, zone } } : {}),
      ...(recurrence ? { recurrence } : {}),
    });
  };
  return (
    <dialog ref={ref} className="received" aria-labelledby={id} onCancel={onClose}>
      <h2 id={id}>{text('title')}</h2>
      <blockquote dir="auto" tabIndex={0}>
        {[shared.title, shared.text].filter(Boolean).join('\n')}
      </blockquote>
      <p>
        {day === undefined
          ? text('none')
          : text('found', { when: whenOf(entry, l10nFor(entry.calendar)) })}
      </p>
      <p className="hint">{text('hint')}</p>
      <div className="actions">
        <button type="button" className="primary" onClick={asEvent}>
          <CalendarPlus size={18} aria-hidden="true" />
          {text('event')}
        </button>
        <button type="button" onClick={asTask}>
          <ListPlus size={18} aria-hidden="true" />
          {text('task')}
        </button>
        <button type="button" onClick={onClose}>
          <X size={18} aria-hidden="true" />
          {l10n.text('event.cancel')}
        </button>
      </div>
    </dialog>
  );
}
