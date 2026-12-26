import { DatabaseBackup, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context';
import { IconButton } from '../IconButton';
import '../install/notice.css';
import { useScience } from '../science/use-science';
import { lastBackup, wantsBackup } from './last-backup';
import { TEXTS } from './texts';
import { useLastBackup } from './use-auto-backup';

const MONTH = 30 * 86_400_000;

/** Above the month: a backup is overdue, or the automatic one does not work. */
export function BackupNotice() {
  const { personal } = useApp();
  const { text } = useScience(TEXTS);
  const last = useLastBackup();
  // It does not have to appear while the page is open.
  const [now] = useState(Date.now);
  const paused = last.folder !== undefined && personal.unreadable > 0;
  const broken = paused || (last.folder !== undefined && last.failed === true);
  if (personal.status !== 'ready') return null;
  if (!broken && (last.folder !== undefined || !wantsBackup(personal.data, last, now))) return null;
  return (
    <section className="install-notice" aria-label={text('title')}>
      <DatabaseBackup size={22} aria-hidden="true" />
      <p>
        {text(
          paused ? 'paused' : broken ? 'failed' : last.at === undefined ? 'noticeNever' : 'notice',
        )}{' '}
        <a href="#settings/backup">{text('open')}</a>
      </p>
      {!broken && (
        <IconButton
          icon={X}
          label={text('later')}
          onClick={() => lastBackup.set({ quietUntil: Date.now() + MONTH })}
        />
      )}
    </section>
  );
}
