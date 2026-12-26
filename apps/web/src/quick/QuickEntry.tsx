import { fromInstant } from '@rojan/event-engine';
import { Check, SquarePen, WandSparkles } from 'lucide-react';
import { useState } from 'react';
import { useMinute } from '../browser-state';
import { useApp } from '../context';
import { buildEvent } from '../event-draft';
import { viewerZone } from '../settings';
import { draftFrom, whenOf } from './draft';
import { parseQuick } from './parse';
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

  const draft = () => draftFrom(entry, selected, settings, l10n.number);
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
                <span>{whenOf(entry, l10nFor(entry.calendar))}</span>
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
