import { platform } from '@platform';
import { writeBackup, type PersonalData } from '@rojan/event-engine';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { createQueue } from '../copy-log';
import { settingsForBackup, type Settings } from '../settings';
import { isEmpty, lastBackup, nameFor, outdated, printOf, type LastBackup } from './last-backup';

const NOTHING: LastBackup = {};
export const useLastBackup = () =>
  // The pages of the website are written where there is no storage.
  useSyncExternalStore(lastBackup.subscribe, lastBackup.get, () => NOTHING);

const { autoBackup } = platform;
const oneByOne = createQueue();
/** So that a row of changes becomes one file. */
const QUIET = 20_000;

/** Writes a file if anything has changed since the last one. Never rejects. */
const write = (data: PersonalData, settings: Settings) =>
  oneByOne(async () => {
    const { folder, print, failed, files = [], ...last } = lastBackup.get();
    const { device = crypto.randomUUID().slice(0, 4) } = last;
    const kept = settingsForBackup(settings);
    const next = printOf(data, kept);
    // An empty app is a new one, or one that has lost its data; the good backups must stay.
    if (!autoBackup || folder === undefined || isEmpty(data)) return;
    if (print === next && !failed) return;
    const now = Date.now();
    try {
      const there = await autoBackup.write({
        name: nameFor(device, now),
        text: writeBackup({
          createdAt: new Date(now).toISOString(),
          data,
          settings: kept,
        }),
      });
      const old = outdated(there, { device, files });
      const complete = [...files.filter((name) => !old.includes(name)), there.written];
      lastBackup.set({
        at: now,
        print: next,
        failed: undefined,
        device,
        // Far more than are kept, in case the folder does not list them.
        files: complete.slice(-50),
      });
      // If this fails, the next backup tries again.
      if (old.length > 0) await autoBackup.remove(old).catch(() => undefined);
    } catch {
      lastBackup.set({ failed: true });
    }
  });

/** While the app is used: a little after a change, and when the user leaves. */
export function useAutoBackup(props: { ready: boolean; data: PersonalData; settings: Settings }) {
  const { ready, data, settings } = props;
  const { folder } = useLastBackup();
  const run = useCallback(() => void write(data, settings), [data, settings]);
  useEffect(() => {
    if (!autoBackup || !ready || folder === undefined) return;
    const timer = setTimeout(run, QUIET);
    const leave = () => {
      if (document.visibilityState === 'hidden') run();
    };
    document.addEventListener('visibilitychange', leave);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', leave);
    };
  }, [ready, folder, run]);
}

/** Asks for the folder and writes the first file. Resolves with false if the user cancels. */
export async function chooseFolder(data: PersonalData, settings: Settings): Promise<boolean> {
  const folder = await autoBackup!.choose();
  if (folder === undefined) return false;
  lastBackup.set({ folder, print: undefined, failed: undefined, files: undefined });
  await write(data, settings);
  return true;
}

export async function forgetFolder(): Promise<void> {
  lastBackup.set({ folder: undefined, print: undefined, failed: undefined });
  await autoBackup!.forget();
}
