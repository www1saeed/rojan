import { lazyDatabase } from '../storage/database';
import { createIndexedDbRepository } from '../storage/indexed-db-repository';
import { createReminderLog } from '../storage/reminder-log';
import type { Files, Platform } from './types';
import { listenForPrompt, webInstaller } from './web-installer';
import { webNotifier } from './web-notifier';

const DATABASE = 'rojan';

const save: Files['save'] = ({ name, text, type }) => {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser needs the address until the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return Promise.resolve();
};

/** On the iPhone, an app on the home screen has no list of downloads, but it can hand files over. */
const share: Files['share'] = async (file) => {
  const files = [new File([file.text], file.name, { type: file.type })];
  if (!navigator.canShare?.({ files })) return save(file);
  try {
    await navigator.share({ files });
  } catch (error) {
    // The user has closed the list without a choice.
    if ((error as DOMException).name !== 'AbortError') throw error;
  }
};

export const platform: Platform = {
  showsOffline: true,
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
    ...(webInstaller.device() === 'ios' ? { share } : {}),
  },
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
