import {
  ArchiveRestore,
  DatabaseBackup,
  Download,
  FolderOpen,
  LockOpen,
  Share2,
  X,
} from 'lucide-react';
import { civilDateAt } from '@rojan/calendar-core';
import {
  compareData,
  dayToIso,
  exchangeChange,
  readBackup,
  restoreChange,
  writeBackup,
  type Backup,
  type BackupProblem,
  type Choice,
  type RestoreMode,
} from '@rojan/event-engine';
import { useEffect, useRef, useState } from 'react';
import { platform } from '@platform';
import type { TextFile } from '../platform/types';
import { useSubpage } from '../browser-state';
import { engine } from '../calendar';
import { useApp } from '../context';
import { askForReminders } from '../notification-state';
import { useFiles } from '../files';
import { useScience } from '../science/use-science';
import { AutoBackup } from './AutoBackup';
import './backup.css';
import { Differences } from './Exchange';
import { lastBackup } from './last-backup';
import { lockBackup, MIN_PASSWORD, readLocked, unlockBackup, type LockedBackup } from './locked';
import { TEXTS } from './texts';
import { useLastBackup } from './use-auto-backup';
import { PanelTitle } from '../PanelTitle';
import { taskEvents } from '../tasks/model';
import { parseSettings, viewerZone, type Settings, settingsForBackup } from '../settings';

const MAX_FILE_SIZE = 50 * 1024 * 1024;

export function BackupPanel({ onSettings }: { onSettings: (settings: Settings) => void }) {
  const { l10n, settings, personal, today } = useApp();
  const { text: ownText } = useScience(TEXTS);
  const { at } = useLastBackup();
  const top = useRef<HTMLElement>(null);
  const wanted = useSubpage() === 'backup';
  useEffect(() => {
    if (wanted) top.current?.scrollIntoView();
  }, [wanted]);
  const [opened, setOpened] = useState<Backup | null>(null);
  const [locked, setLocked] = useState<LockedBackup | null>(null);
  const [problem, setProblem] = useState<BackupProblem | null>(null);
  const [password, setPassword] = useState<{ first: string; second: string } | null>(null);
  const [wrong, setWrong] = useState<'short' | 'different' | 'failed' | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, status } = personal;

  const { save, share, problem: fileProblem } = useFiles();
  const backupFile = () => ({
    name: `rojan-backup-${dayToIso(engine, today)}.json`,
    text: writeBackup({
      createdAt: new Date().toISOString(),
      data,
      settings: settingsForBackup(settings),
    }),
    type: 'application/json',
  });

  /** Hands the backup over, encrypted if the user wants that. */
  const write = async (hand: (file: TextFile, done: () => void) => void) => {
    const file = backupFile();
    const now = Date.now();
    const done = () => lastBackup.set({ at: now, quietUntil: undefined });
    if (!password) return hand(file, done);
    const { first, second } = password;
    if ([...first].length < MIN_PASSWORD) return setWrong('short');
    if (first !== second) return setWrong('different');
    setBusy(true);
    try {
      hand({ ...file, text: await lockBackup(file.text, first) }, done);
      setPassword({ first: '', second: '' });
    } catch {
      setWrong('failed');
    } finally {
      setBusy(false);
    }
  };

  const read = (text: string) => {
    const result = readBackup(engine, text);
    if ('problem' in result) setProblem(result.problem);
    else setOpened(result.backup);
  };
  const open = async (file: File) => {
    setOpened(null);
    setLocked(null);
    setProblem(null);
    if (file.size > MAX_FILE_SIZE) {
      setProblem('not-a-backup');
      return;
    }
    const text = await file.text();
    const found = readLocked(text);
    if (found) setLocked(found);
    else read(text);
  };

  return (
    <section className="panel" ref={top}>
      <PanelTitle icon={DatabaseBackup}>{l10n.text('backup.title')}</PanelTitle>
      {platform.texts.backup.map((text, index) => (
        <p key={text} className={index > 0 ? 'hint' : undefined}>
          {l10n.text(text)}
        </p>
      ))}
      {at !== undefined && (
        <p>
          {ownText('last', {
            date: l10n.date(
              engine.convert(civilDateAt(new Date(at), viewerZone(settings)), settings.primary),
            ),
          })}
        </p>
      )}
      <AutoBackup />
      <div>
        <label className="backup-check">
          <input
            type="checkbox"
            checked={password !== null}
            onChange={(e) => {
              setWrong(null);
              setPassword(e.target.checked ? { first: '', second: '' } : null);
            }}
          />
          {l10n.text('backup.password.use')}
        </label>
        {password && (
          <div className="backup-password">
            <p>{l10n.text('backup.password.warning')}</p>
            <div className="fields">
              {(['first', 'second'] as const).map((which) => (
                <label key={which}>
                  {l10n.text(`backup.password.${which}`)}
                  <input
                    type="password"
                    autoComplete="new-password"
                    dir="auto"
                    value={password[which]}
                    aria-invalid={wrong !== null}
                    onChange={(e) => {
                      setWrong(null);
                      setPassword({ ...password, [which]: e.target.value });
                    }}
                  />
                </label>
              ))}
            </div>
            <p role="alert" className="error">
              {wrong && l10n.text(`backup.password.${wrong}`, { count: MIN_PASSWORD })}
            </p>
          </div>
        )}
        <button
          type="button"
          disabled={status !== 'ready' || busy}
          onClick={() => void write(save)}
        >
          <Download size={18} aria-hidden="true" />
          {l10n.text('backup.export')}
        </button>{' '}
        {share && (
          <button
            type="button"
            disabled={status !== 'ready' || busy}
            onClick={() => void write(share)}
          >
            <Share2 size={18} aria-hidden="true" />
            {l10n.text('file.share')}
          </button>
        )}
        <p role="alert" className="error">
          {fileProblem}
        </p>
        <p className="hint">
          {l10n.text(password ? 'backup.contents.locked' : 'backup.contents', {
            events: data.events.length,
            categories: data.categories.length,
          })}
        </p>
      </div>
      <label className="file button-like">
        <FolderOpen size={18} aria-hidden="true" />
        {l10n.text('backup.import')}
        <input
          className="visually-hidden"
          type="file"
          accept={platform.files.accept?.backup}
          disabled={status !== 'ready'}
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Allow choosing the same file again.
            e.target.value = '';
            if (file) void open(file);
          }}
        />
      </label>
      <p role="alert" className="error">
        {problem && l10n.text(`backup.problem.${problem}`)}
      </p>
      {locked && (
        <Unlock
          locked={locked}
          onOpen={(text) => {
            setLocked(null);
            read(text);
          }}
          onClose={() => setLocked(null)}
        />
      )}
      {opened && (
        <Restore backup={opened} onSettings={onSettings} onClose={() => setOpened(null)} />
      )}
    </section>
  );
}

function Unlock(props: {
  locked: LockedBackup;
  onOpen: (text: string) => void;
  onClose: () => void;
}) {
  const { locked, onOpen, onClose } = props;
  const { l10n } = useApp();
  const [password, setPassword] = useState('');
  const [state, setState] = useState<'typing' | 'busy' | 'wrong'>('typing');
  const unlock = async () => {
    setState('busy');
    const text = await unlockBackup(locked, password).catch(() => undefined);
    if (text === undefined) setState('wrong');
    else onOpen(text);
  };
  return (
    <form
      className="restore backup-password"
      onSubmit={(e) => {
        e.preventDefault();
        void unlock();
      }}
    >
      <h3>{l10n.text('backup.locked')}</h3>
      <div className="fields">
        <label>
          {l10n.text('backup.password.first')}
          <input
            autoFocus
            type="password"
            autoComplete="off"
            dir="auto"
            value={password}
            aria-invalid={state === 'wrong'}
            onChange={(e) => {
              setState('typing');
              setPassword(e.target.value);
            }}
          />
        </label>
      </div>
      <p role="alert" className="error">
        {state === 'wrong' && l10n.text('backup.password.wrong')}
      </p>
      <div className="actions">
        <button type="submit" className="primary" disabled={state === 'busy' || !password}>
          <LockOpen size={18} aria-hidden="true" />
          {l10n.text('backup.unlock')}
        </button>
        <button type="button" onClick={onClose}>
          <X size={18} aria-hidden="true" />
          {l10n.text('event.cancel')}
        </button>
      </div>
    </form>
  );
}

type Mode = RestoreMode | 'exchange';

/** Shows what a restore would change before anything happens. */
function Restore(props: {
  backup: Backup;
  onSettings: (settings: Settings) => void;
  onClose: () => void;
}) {
  const { l10n, settings, personal, change } = useApp();
  const { text: ownText } = useScience(TEXTS);
  const { backup, onSettings, onClose } = props;
  const [mode, setMode] = useState<Mode>('merge');
  const [withSettings, setWithSettings] = useState(false);

  const [choices, setChoices] = useState<ReadonlyMap<string, Choice>>(new Map());
  const comparison = mode === 'exchange' ? compareData(personal.data, backup.data) : undefined;
  const changeAt = (now: string) =>
    mode === 'exchange'
      ? exchangeChange(personal.data, backup.data, choices, now)
      : restoreChange(personal.data, backup.data, mode);
  // The time only matters for what is stored.
  const next = changeAt(backup.createdAt);
  const existing = new Set(personal.data.events.map(({ id }) => id));
  const put = next.events.put ?? [];
  const changed = put.filter(({ id }) => existing.has(id)).length;
  const date = engine.convert(
    civilDateAt(new Date(backup.createdAt), viewerZone(settings)),
    settings.primary,
  );

  const restore = async () => {
    const now = new Date().toISOString();
    if (!(await change(changeAt(now), l10n.text('backup.restored')))) return;
    askForReminders([...put, ...taskEvents(next.tasks.put)]);
    if (withSettings) onSettings(parseSettings(backup.settings, settings));
    onClose();
  };

  return (
    <div className="restore">
      <h3>{l10n.text('backup.from', { date: l10n.date(date) })}</h3>
      <fieldset>
        <legend>{l10n.text('backup.mode')}</legend>
        {(['merge', 'exchange', 'replace'] as const).map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="restore-mode"
              checked={mode === option}
              onChange={() => setMode(option)}
            />
            {l10n.text(`backup.mode.${option}`)}
          </label>
        ))}
      </fieldset>
      {backup.settings !== undefined && (
        <label>
          <input
            type="checkbox"
            checked={withSettings}
            onChange={(e) => setWithSettings(e.target.checked)}
          />
          {l10n.text('backup.settings')}
        </label>
      )}
      {comparison && (
        <Differences comparison={comparison} choices={choices} onChoose={setChoices} />
      )}
      <dl className="facts">
        <dt>{l10n.text('backup.preview.new')}</dt>
        <dd>{l10n.number(put.length - changed)}</dd>
        <dt>{l10n.text('backup.preview.changed')}</dt>
        <dd>{l10n.number(changed)}</dd>
        <dt>{l10n.text('backup.preview.removed')}</dt>
        <dd>{l10n.number(next.events.remove?.length ?? 0)}</dd>
        {(next.tasks.put ?? []).length > 0 && (
          <>
            <dt>{l10n.text('backup.preview.tasks')}</dt>
            <dd>{l10n.number(next.tasks.put!.length)}</dd>
          </>
        )}
        {(next.fasts.put ?? []).length > 0 && (
          <>
            <dt>{ownText('fasts')}</dt>
            <dd>
              {l10n.number(
                next.fasts.put!.reduce((sum, fast) => sum + ('count' in fast ? fast.count : 1), 0),
              )}
            </dd>
          </>
        )}
        {comparison && comparison.stayDeleted > 0 && (
          <>
            <dt>{l10n.text('exchange.device.stayDeleted')}</dt>
            <dd>{l10n.number(comparison.stayDeleted)}</dd>
          </>
        )}
      </dl>
      <div className="actions">
        <button type="button" className="primary" onClick={() => void restore()}>
          <ArchiveRestore size={18} aria-hidden="true" />
          {l10n.text('backup.restore')}
        </button>
        <button type="button" onClick={onClose}>
          <X size={18} aria-hidden="true" />
          {l10n.text('event.cancel')}
        </button>
      </div>
    </div>
  );
}
