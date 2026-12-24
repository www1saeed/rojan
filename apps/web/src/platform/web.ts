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
    reminders: {
      limit: 'reminders.limit',
      denied: 'reminders.denied',
      unsupported: 'reminders.unsupported',
    },
  },
  notifier: webNotifier,
  createStorage(engine) {
    const database = lazyDatabase(DATABASE);
    return {
      personal: createIndexedDbRepository(engine, DATABASE, database),
      reminders: createReminderLog(DATABASE, database),
    };
  },
  start: () => undefined,
};
