import { ArchiveRestore, DatabaseBackup, Download, FolderOpen, Share2, X } from 'lucide-react';
import { civilDateAt } from '@rojan/calendar-core';
import {
  dayToIso,
  readBackup,
  restoreChange,
  writeBackup,
  type Backup,
  type BackupProblem,
  type RestoreMode,
} from '@rojan/event-engine';
import { useState } from 'react';
import { platform } from '@platform';
import { engine } from './calendar';
import { useApp } from './context';
import { askForReminders } from './notification-state';
import { useFiles } from './files';
import { PanelTitle } from './PanelTitle';
import { parseSettings, viewerZone, type Settings, settingsForBackup } from './settings';

const MAX_FILE_SIZE = 50 * 1024 * 1024;

export function BackupPanel({ onSettings }: { onSettings: (settings: Settings) => void }) {
  const { l10n, settings, personal, today } = useApp();
  const [opened, setOpened] = useState<Backup | null>(null);
  const [problem, setProblem] = useState<BackupProblem | null>(null);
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

  const open = async (file: File) => {
    setOpened(null);
    setProblem(null);
    if (file.size > MAX_FILE_SIZE) {
      setProblem('not-a-backup');
      return;
    }
    const result = readBackup(engine, await file.text());
    if ('problem' in result) setProblem(result.problem);
    else setOpened(result.backup);
  };

  return (
    <section className="panel">
      <PanelTitle icon={DatabaseBackup}>{l10n.text('backup.title')}</PanelTitle>
      {platform.texts.backup.map((text, index) => (
        <p key={text} className={index > 0 ? 'hint' : undefined}>
          {l10n.text(text)}
        </p>
      ))}
      <div>
        <button type="button" disabled={status !== 'ready'} onClick={() => save(backupFile())}>
          <Download size={18} aria-hidden="true" />
          {l10n.text('backup.export')}
        </button>{' '}
        {share && (
          <button type="button" disabled={status !== 'ready'} onClick={() => share(backupFile())}>
            <Share2 size={18} aria-hidden="true" />
            {l10n.text('file.share')}
          </button>
        )}
        <p role="alert" className="error">
          {fileProblem}
        </p>
        <p className="hint">
          {l10n.text('backup.contents', {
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
      {opened && (
        <Restore backup={opened} onSettings={onSettings} onClose={() => setOpened(null)} />
      )}
    </section>
  );
}

/** Shows what a restore would change before anything happens. */
function Restore(props: {
  backup: Backup;
  onSettings: (settings: Settings) => void;
  onClose: () => void;
}) {
  const { l10n, settings, personal, change } = useApp();
  const { backup, onSettings, onClose } = props;
  const [mode, setMode] = useState<RestoreMode>('merge');
  const [withSettings, setWithSettings] = useState(false);

  const next = restoreChange(personal.data, backup.data, mode);
  const existing = new Set(personal.data.events.map(({ id }) => id));
  const put = next.events.put ?? [];
  const changed = put.filter(({ id }) => existing.has(id)).length;
  const date = engine.convert(
    civilDateAt(new Date(backup.createdAt), viewerZone(settings)),
    settings.primary,
  );

  const restore = async () => {
    if (!(await change(next, l10n.text('backup.restored')))) return;
    askForReminders(put);
    if (withSettings) onSettings(parseSettings(backup.settings, settings));
    onClose();
  };

  return (
    <div className="restore">
      <h3>{l10n.text('backup.from', { date: l10n.date(date) })}</h3>
      <fieldset>
        <legend>{l10n.text('backup.mode')}</legend>
        {(['merge', 'replace'] as const).map((option) => (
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
      <dl className="facts">
        <dt>{l10n.text('backup.preview.new')}</dt>
        <dd>{l10n.number(put.length - changed)}</dd>
        <dt>{l10n.text('backup.preview.changed')}</dt>
        <dd>{l10n.number(changed)}</dd>
        <dt>{l10n.text('backup.preview.removed')}</dt>
        <dd>{l10n.number(next.events.remove?.length ?? 0)}</dd>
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
