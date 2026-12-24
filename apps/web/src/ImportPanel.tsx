import { Check, FolderOpen, X } from 'lucide-react';
import {
  planImport,
  readCalendar,
  type FileProblem,
  type ReadCalendar,
  type SkipReason,
} from '@rojan/ical';
import { useMemo, useState } from 'react';
import { engine } from './calendar';
import { useApp } from './context';
import { decodeCalendarFile } from './decode';
import { platform } from '@platform';
import { askForReminders } from './notification-state';
import { viewerZone } from './settings';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const LISTED = 20;

/** Reads a calendar file and shows what would happen before anything changes. */
export function ImportPanel() {
  const { l10n, settings, personal } = useApp();
  const [opened, setOpened] = useState<{ name: string; calendar: ReadCalendar } | null>(null);
  const [problem, setProblem] = useState<FileProblem | 'encoding' | 'unexpected' | null>(null);

  const open = async (file: File) => {
    setOpened(null);
    setProblem(null);
    if (file.size > MAX_FILE_SIZE) {
      setProblem('too-large');
      return;
    }
    try {
      const text = decodeCalendarFile(new Uint8Array(await file.arrayBuffer()));
      if (text === undefined) {
        setProblem('encoding');
        return;
      }
      const result = readCalendar(text, {
        engine,
        zone: viewerZone(settings),
        now: Date.now(),
        untitled: l10n.text('import.untitled'),
      });
      if ('problem' in result) setProblem(result.problem);
      else setOpened({ name: file.name, calendar: result.calendar });
    } catch {
      // For example, the file was moved or deleted after it was chosen.
      setProblem('unexpected');
    }
  };

  return (
    <>
      <label className="file button-like">
        <FolderOpen size={18} aria-hidden="true" />
        {l10n.text('import.open')}
        <input
          className="visually-hidden"
          type="file"
          accept={platform.files.accept?.calendar}
          disabled={personal.status !== 'ready'}
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Allow choosing the same file again.
            e.target.value = '';
            if (file) void open(file);
          }}
        />
      </label>
      <p role="alert" className="error">
        {problem && l10n.text(`import.problem.${problem}`)}
      </p>
      {opened && <Preview {...opened} onClose={() => setOpened(null)} />}
    </>
  );
}

function Preview(props: { name: string; calendar: ReadCalendar; onClose: () => void }) {
  const { l10n, personal, change } = useApp();
  const { name, calendar, onClose } = props;
  const plan = useMemo(
    () => planImport(engine, personal.data, calendar, () => crypto.randomUUID()),
    [personal.data, calendar],
  );
  const { events, skipped, others } = calendar;
  const lost = useMemo(() => countLost(events), [events]);
  const floating = events.filter((event) => event.floating).length;

  const store = async () => {
    const count = plan.added + plan.changed;
    if (!(await change(plan.change, l10n.text('import.done', { count })))) return;
    askForReminders(plan.change.events?.put ?? []);
    onClose();
  };

  return (
    <div className="restore">
      <h3>
        <bdi>{name}</bdi>
      </h3>
      <dl className="facts">
        <dt>{l10n.text('backup.preview.new')}</dt>
        <dd>{l10n.number(plan.added)}</dd>
        <dt>{l10n.text('backup.preview.changed')}</dt>
        <dd>{l10n.number(plan.changed)}</dd>
        <dt>{l10n.text('import.kept')}</dt>
        <dd>{l10n.number(plan.kept)}</dd>
        <dt>{l10n.text('import.skipped')}</dt>
        <dd>{l10n.number(skipped.length)}</dd>
      </dl>
      {skipped.length > 0 && (
        <div>
          <h4>{l10n.text('import.skipped.title')}</h4>
          <ul className="import-notes">
            {skipped.slice(0, LISTED).map(({ title, reason }, index) => (
              <li key={index}>
                <bdi>{title}</bdi>: {l10n.text(`import.reason.${reason satisfies SkipReason}`)}
              </li>
            ))}
          </ul>
          {skipped.length > LISTED && (
            <p className="hint">{l10n.text('event.more', { count: skipped.length - LISTED })}</p>
          )}
        </div>
      )}
      {lost.length > 0 && (
        <div>
          <h4>{l10n.text('import.lost.title')}</h4>
          <p className="hint">{l10n.text('import.lost.hint')}</p>
          <ul className="import-notes">
            {lost.map(([field, count]) => (
              <li key={field}>
                <bdi>{field}</bdi> ({l10n.number(count)})
              </li>
            ))}
          </ul>
        </div>
      )}
      {floating > 0 && <p className="hint">{l10n.text('import.floating', { count: floating })}</p>}
      {others > 0 && <p className="hint">{l10n.text('import.others', { count: others })}</p>}
      <div className="actions">
        <button
          type="button"
          className="primary"
          disabled={plan.added + plan.changed === 0}
          onClick={() => void store()}
        >
          <Check size={18} aria-hidden="true" />
          {l10n.text('import.store')}
        </button>
        <button type="button" onClick={onClose}>
          <X size={18} aria-hidden="true" />
          {l10n.text('event.cancel')}
        </button>
      </div>
    </div>
  );
}

/** How many events lose each field, the most frequent first. */
function countLost(events: ReadCalendar['events']): [string, number][] {
  const counts = new Map<string, number>();
  for (const { lost } of events) {
    for (const field of lost) counts.set(field, (counts.get(field) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}
