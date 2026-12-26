import { useState } from 'react';
import { platform } from '@platform';
import { useApp } from './context';
import type { ImageFile, TextFile } from './platform/types';

/** Saves or shares a file, with a message if that fails. */
export function useFiles() {
  const { l10n } = useApp();
  const [failed, setFailed] = useState(false);
  /** Tells whether it worked. */
  const run = (task: Promise<void>): Promise<boolean> => {
    setFailed(false);
    return task.then(
      () => true,
      () => {
        setFailed(true);
        return false;
      },
    );
  };
  const { share, shareImage, copyImage } = platform.files;
  return {
    problem: failed ? l10n.text('file.failed') : '',
    save: (file: TextFile | ImageFile) => void run(platform.files.save(file)),
    share: share && ((file: TextFile) => void run(share(file))),
    shareImage: shareImage && ((file: ImageFile) => void run(shareImage(file))),
    copyImage: copyImage && ((picture: Promise<Blob>) => run(copyImage(picture))),
  };
}
