import { sharedIn } from '../into/shared';
import { lazyDatabase } from '../storage/database';
import { createIndexedDbRepository } from '../storage/indexed-db-repository';
import { createReminderLog } from '../storage/reminder-log';
import type { Files, ImageFile, Platform, TextFile } from './types';
import { listenForPrompt, webInstaller } from './web-installer';
import { webNotifier } from './web-notifier';

const DATABASE = 'rojan';

const save: Files['save'] = (file) => {
  const { name } = file;
  const url = URL.createObjectURL(
    'data' in file ? file.data : new Blob([file.text], { type: `${file.type};charset=utf-8` }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser needs the address until the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return Promise.resolve(true);
};

/** On the iPhone, an app on the home screen has no list of downloads, but it can hand files over. */
const share = async (file: TextFile | ImageFile): Promise<boolean> => {
  const content = 'data' in file ? file.data : file.text;
  const files = [new File([content], file.name, { type: file.type })];
  if (!navigator.canShare?.({ files })) return save(file);
  try {
    await navigator.share({ files });
    return true;
  } catch (error) {
    // The user has closed the list without a choice.
    if ((error as DOMException).name !== 'AbortError') throw error;
    return false;
  }
};

/** Also true on many computers. The static pages are written where there is no browser. */
const sharesImages = (): boolean =>
  typeof navigator !== 'undefined' &&
  typeof File !== 'undefined' &&
  (navigator.canShare?.({ files: [new File([''], 'card.png', { type: 'image/png' })] }) ?? false);

const copiesImages = (): boolean =>
  typeof ClipboardItem !== 'undefined' && typeof navigator.clipboard?.write === 'function';

export const platform: Platform = {
  showsOffline: true,
  onText(listener) {
    const shared = sharedIn(window.location.search);
    if (shared) {
      // Gone at once, so that it comes back neither when loading again nor in the history.
      window.history.replaceState(null, '', window.location.pathname);
      listener(shared);
    }
    return () => undefined;
  },
  texts: {
    storageFailed: 'storage.failed',
    settingsFailed: 'app.storage',
    backup: ['backup.hint', 'backup.safari'],
    privacy: [
      'privacy.local',
      'privacy.web',
      'privacy.web.links',
      'privacy.web.delete',
      'privacy.extension',
    ],
    reminders: {
      limit: 'reminders.limit',
      denied: 'reminders.denied',
      unsupported: 'reminders.unsupported',
    },
  },
  notifier: webNotifier,
  files: {
    accept: { backup: '.json,application/json', calendar: '.ics,text/calendar' },
    save,
    ...(webInstaller.device() === 'ios'
      ? { share }
      : {
          // Without a pause, browsers leave out some of the downloads.
          saveAll: async (file) => {
            await save(file);
            await new Promise((resolve) => setTimeout(resolve, 300));
          },
        }),
    ...(sharesImages() ? { shareImage: share } : {}),
    // Safari asks for the promise itself, because the click counts only for a moment.
    ...(copiesImages()
      ? {
          copyImage: (picture) =>
            navigator.clipboard.write([new ClipboardItem({ 'image/png': picture })]),
        }
      : {}),
  },
  ...(typeof navigator !== 'undefined' && 'share' in navigator
    ? {
        shareLink: async (link: { title: string; url: string }) => {
          try {
            await navigator.share(link);
          } catch (error) {
            // The user has closed the list without a choice.
            if ((error as DOMException).name !== 'AbortError') throw error;
          }
        },
      }
    : {}),
  copyText: (text) => navigator.clipboard.writeText(text),
  locate: () =>
    new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(({ coords }) => resolve(coords), reject, {
        maximumAge: 3_600_000,
        timeout: 30_000,
      }),
    ),
  print(name) {
    const { title } = document;
    document.title = name;
    // Some browsers go on while the window is open, so the name may not change back too early.
    window.addEventListener('afterprint', () => (document.title = title), { once: true });
    window.print();
    return Promise.resolve();
  },
  createStorage(engine) {
    const database = lazyDatabase(DATABASE);
    return {
      personal: createIndexedDbRepository(engine, DATABASE, database),
      reminders: createReminderLog(DATABASE, database),
    };
  },
  install: webInstaller,
  start: listenForPrompt,
};
