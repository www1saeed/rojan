import { platform } from '@platform';
import { FolderSync, PowerOff } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context';
import { useScience } from '../science/use-science';
import { TEXTS, type BackupText } from './texts';
import { chooseFolder, forgetFolder, useLastBackup } from './use-auto-backup';

/** Where backups go without asking. Only the Android app can do that. */
export function AutoBackup() {
  const { settings, personal } = useApp();
  const { text } = useScience(TEXTS);
  const { folder, failed } = useLastBackup();
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<BackupText>();
  if (!platform.autoBackup) return null;
  const run = async (task: () => Promise<unknown>, done?: BackupText) => {
    setBusy(true);
    setState(undefined);
    try {
      await task();
      setState(done);
    } catch {
      setState('notChosen');
    } finally {
      setBusy(false);
    }
  };
  const on = folder !== undefined;
  // What is missing would be missing in the backup as well.
  const paused = personal.unreadable > 0;
  return (
    <div className="backup-auto">
      <h3>{text('auto')}</h3>
      <p>{text('autoHint')}</p>
      <p className="hint">{text('autoLost')}</p>
      {on && (
        <p>
          <bdi>{text('folder', { name: folder })}</bdi>
        </p>
      )}
      {paused && <p role="alert">{text('paused')}</p>}
      {on && failed && !paused && (
        <p role="alert" className="error">
          {text('failed')}
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          disabled={busy || paused || personal.status !== 'ready'}
          onClick={() => void run(() => chooseFolder(personal.data, settings))}
        >
          <FolderSync size={18} aria-hidden="true" />
          {text(on ? 'other' : 'choose')}
        </button>
        {on && (
          <button type="button" disabled={busy} onClick={() => void run(forgetFolder, 'stopped')}>
            <PowerOff size={18} aria-hidden="true" />
            {text('stop')}
          </button>
        )}
      </div>
      <p role="status">{state && text(state)}</p>
    </div>
  );
}
