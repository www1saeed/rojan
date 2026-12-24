import { App } from '@capacitor/app';
import { registerPlugin } from '@capacitor/core';
import {
  createSqliteReminderLog,
  createSqliteRepository,
  type SqlDatabase,
} from '../storage/sqlite';
import { androidNotifier } from './android-notifier';
import { goBack } from './back';
import type { Platform } from './types';

const DATABASE = 'rojan.db';
const database = registerPlugin<SqlDatabase>('Database');

export const platform: Platform = {
  showsOffline: false,
  texts: {
    storageFailed: 'storage.failed.app',
    settingsFailed: 'app.storage.app',
    backup: ['backup.hint.app'],
    reminders: {
      limit: 'reminders.limit.app',
      denied: 'reminders.denied.app',
      unsupported: 'reminders.denied.app',
    },
  },
  notifier: androidNotifier,
  createStorage: (engine) => ({
    personal: createSqliteRepository(engine, database, DATABASE),
    reminders: createSqliteReminderLog(database, DATABASE),
  }),
  start() {
    void App.addListener('backButton', ({ canGoBack }) =>
      goBack([...document.querySelectorAll('dialog')], canGoBack, {
        back: () => window.history.back(),
        leave: () => void App.minimizeApp(),
      }),
    );
  },
};
