import { lazyDatabase } from '../storage/database';
import { createIndexedDbRepository } from '../storage/indexed-db-repository';
import { createReminderLog } from '../storage/reminder-log';
import type { Platform } from './types';
import { webNotifier } from './web-notifier';

const DATABASE = 'rojan';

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
    save({ name, text, type }) {
      const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      // The browser needs the address until the download has started.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return Promise.resolve();
    },
  },
  locate: () =>
    new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(({ coords }) => resolve(coords), reject, {
        maximumAge: 3_600_000,
        timeout: 30_000,
      }),
    ),
  createStorage(engine) {
    const database = lazyDatabase(DATABASE);
    return {
      personal: createIndexedDbRepository(engine, DATABASE, database),
      reminders: createReminderLog(DATABASE, database),
    };
  },
  start: () => undefined,
};
