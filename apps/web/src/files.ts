import { useState } from 'react';
import { platform } from '@platform';
import { useApp } from './context';
import type { ImageFile, TextFile } from './platform/types';

/** Saves or shares a file, with a message if that fails. */
export function useFiles() {
  const { l10n } = useApp();
  const [failed, setFailed] = useState(false);
  /** "done" is called unless it fails or the user cancels. */
  const run = (task: Promise<boolean>, done?: () => void) => {
    setFailed(false);
    void task.then(
      (worked) => {
        if (worked) done?.();
      },
      () => setFailed(true),
    );
  };
  const { share } = platform.files;
  return {
    problem: failed ? l10n.text('file.failed') : '',
    save: (file: TextFile | ImageFile, done?: () => void) => run(platform.files.save(file), done),
    share: share && ((file: TextFile, done?: () => void) => run(share(file), done)),
  };
}
