import { useState } from 'react';
import { platform } from '@platform';
import { useApp } from './context';
import type { TextFile } from './platform/types';

/** Saves or shares a file, with a message if that fails. */
export function useFiles() {
  const { l10n } = useApp();
  const [failed, setFailed] = useState(false);
  const run = (task: Promise<void>) => {
    setFailed(false);
    task.catch(() => setFailed(true));
  };
  const { share } = platform.files;
  return {
    problem: failed ? l10n.text('file.failed') : '',
    save: (file: TextFile) => run(platform.files.save(file)),
    share: share && ((file: TextFile) => run(share(file))),
  };
}
