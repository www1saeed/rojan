import { CalendarSync, Download, Share2, Table } from 'lucide-react';
import { EXPANDED_YEARS } from '@rojan/ical';
import { useMemo, useState } from 'react';
import { asIcsFile, calendarFile } from './calendar-file';
import { useApp } from './context';
import { useFiles } from './files';
import { ImportPanel } from './ImportPanel';
import { PanelTitle } from './PanelTitle';
import { to } from './pages/addresses';
import { TEXTS } from './share/texts';
import { tableFile } from './table-file';

/** Calendar files for other apps. */
export function ExchangePanel() {
  const { l10n } = useApp();
  return (
    <section className="panel">
      <PanelTitle icon={CalendarSync}>{l10n.text('exchange.title')}</PanelTitle>
      <p>{l10n.text('exchange.hint')}</p>
      <Export />
      <ImportPanel />
      <p>
        <a href={to('event', l10n.locale)}>{TEXTS[l10n.locale].inApp}</a>
      </p>
    </section>
  );
}

function Export() {
  const { l10n, personal, settings, today } = useApp();
  const { data, status } = personal;
  const [categoryId, setCategoryId] = useState('');
  const chosen = useMemo(
    () => ({
      events: data.events.filter((event) => !categoryId || event.categoryId === categoryId),
      categories: data.categories,
    }),
    [data, categoryId],
  );
  const file = useMemo(() => calendarFile(chosen, today, l10n), [chosen, today, l10n]);
  const { written, expanded } = file;
  const { save, share, problem } = useFiles();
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
        onClick={() => save(asIcsFile(file, today))}
      >
        <Download size={18} aria-hidden="true" />
        {l10n.text('exchange.export')}
      </button>
      {share && (
        <button
          type="button"
          disabled={status !== 'ready' || written === 0}
          onClick={() => share(asIcsFile(file, today))}
        >
          <Share2 size={18} aria-hidden="true" />
          {l10n.text('file.share')}
        </button>
      )}
      <button
        type="button"
        disabled={status !== 'ready' || chosen.events.length === 0}
        onClick={() => save(tableFile(chosen, l10n, settings.primary, today))}
      >
        <Table size={18} aria-hidden="true" />
        {l10n.text('exchange.table')}
      </button>
      <p role="alert" className="error">
        {problem}
      </p>
      <p className="hint">{l10n.text('exchange.contents', { events: chosen.events.length })}</p>
      <p className="hint">{l10n.text('exchange.table.hint')}</p>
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
