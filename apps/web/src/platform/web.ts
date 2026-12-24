import { lazyDatabase } from '../storage/database';
import { createIndexedDbRepository } from '../storage/indexed-db-repository';
import { createReminderLog } from '../storage/reminder-log';
import type { Platform } from './types';

const DATABASE = 'rojan';

export const platform: Platform = {
  showsOffline: true,
  texts: {
    storageFailed: 'storage.failed',
    settingsFailed: 'app.storage',
    backup: ['backup.hint', 'backup.safari'],
  },
  createStorage(engine) {
    const database = lazyDatabase(DATABASE);
    return {
      personal: createIndexedDbRepository(engine, DATABASE, database),
      reminders: createReminderLog(DATABASE, database),
    };
  },
  start: () => undefined,
};
