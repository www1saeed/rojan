import { CalendarSync, Download } from 'lucide-react';
import { EXPANDED_YEARS } from '@rojan/ical';
import { useMemo, useState } from 'react';
import { calendarFile, saveCalendarFile } from './calendar-file';
import { useApp } from './context';
import { ImportPanel } from './ImportPanel';
import { PanelTitle } from './PanelTitle';

/** Calendar files for other apps. */
export function ExchangePanel() {
  const { l10n } = useApp();
  return (
    <section className="panel">
      <PanelTitle icon={CalendarSync}>{l10n.text('exchange.title')}</PanelTitle>
      <p>{l10n.text('exchange.hint')}</p>
      <Export />
      <ImportPanel />
    </section>
  );
}

function Export() {
  const { l10n, personal, today } = useApp();
  const { data, status } = personal;
  const [categoryId, setCategoryId] = useState('');
  const chosen = useMemo(
    () => ({
      events: data.events.filter((event) => !categoryId || event.categoryId === categoryId),
      categories: data.categories,
    }),
    [data, categoryId],
  );
  const { written, expanded } = useMemo(() => calendarFile(chosen, today), [chosen, today]);
  return (
    <div className="exchange">
      <label className="setting">
        <span>{l10n.text('exchange.what')}</span>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">{l10n.text('exchange.all')}</option>
          {data.categories.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={status !== 'ready' || written === 0}
        onClick={() => saveCalendarFile(chosen, today)}
      >
        <Download size={18} aria-hidden="true" />
        {l10n.text('exchange.export')}
      </button>
      <p className="hint">{l10n.text('exchange.contents', { events: chosen.events.length })}</p>
      {chosen.events.length > 0 && written === 0 && (
        <p className="hint">{l10n.text('exchange.nothing')}</p>
      )}
      {written > 0 && expanded > 0 && (
        <p className="hint">
          {l10n.text('exchange.expanded', { count: expanded, years: EXPANDED_YEARS })}
        </p>
      )}
    </div>
  );
}
