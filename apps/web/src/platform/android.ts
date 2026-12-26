import { App } from '@capacitor/app';
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import {
  createSqliteReminderLog,
  createSqliteRepository,
  type SqlDatabase,
} from '../storage/sqlite';
import { androidNotifier } from './android-notifier';
import { createCopyLog, createQueue } from '../copy-log';
import { goBack } from './back';
import { planCopy, writtenBy, type KnownRow, type RowChange } from '@rojan/ical';
import type { Ticked } from '../tasks/ticked';
import type {
  AlarmState,
  DeviceCalendar,
  DeviceCopy,
  DeviceEvent,
  ImageFile,
  Platform,
  TextFile,
} from './types';

const DATABASE = 'rojan.db';
const database = registerPlugin<SqlDatabase>('Database');

/** A file that is not a text, in Base64. */
interface EncodedFile {
  readonly name: string;
  readonly type: string;
  readonly data: string;
}
const encoded = async ({ name, type, data }: ImageFile): Promise<EncodedFile> => {
  const bytes = new Uint8Array(await data.arrayBuffer());
  let text = '';
  // All bytes at once would be too many arguments.
  for (let i = 0; i < bytes.length; i += 8192) {
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return { name, type, data: btoa(text) };
};

/** FilesPlugin.java */
interface FilesPlugin {
  save(file: TextFile | EncodedFile): Promise<{ saved: boolean }>;
  /** Without the wanted app, the list of all apps appears. */
  share(file: (TextFile | EncodedFile) & { readonly app?: string }): Promise<void>;
  take(options: { most: number }): Promise<{ name?: string; data?: string }>;
  shareText(options: { text: string; app?: string }): Promise<void>;
  installed(options: { names: readonly string[] }): Promise<{ names: string[] }>;
  addListener(event: 'incoming', listener: () => void): Promise<PluginListenerHandle>;
  addListener(
    event: 'link',
    listener: (link: { address: string }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    event: 'text',
    listener: (shared: { text: string; title?: string }) => void,
  ): Promise<PluginListenerHandle>;
}
const files = registerPlugin<FilesPlugin>('Files');

/** BackupFolderPlugin.java */
interface BackupFolderPlugin {
  choose(): Promise<{ folder?: string }>;
  write(file: { name: string; text: string }): Promise<{ names: string[] }>;
  remove(options: { names: readonly string[] }): Promise<void>;
  forget(): Promise<void>;
}
const backupFolder = registerPlugin<BackupFolderPlugin>('BackupFolder');

/** WidgetPlugin.java */
interface WidgetPlugin {
  update(options: { content: string }): Promise<void>;
  add(options: { kind: 'today' | 'month' | 'tasks' }): Promise<void>;
  ticked(): Promise<{ ticked: Ticked[] }>;
  forgetTicked(options: { ticked: readonly Ticked[] }): Promise<void>;
  addListener(event: 'ticked', listener: () => void): Promise<PluginListenerHandle>;
}
const widget = registerPlugin<WidgetPlugin>('Widget');

/** PrayerAlertsPlugin.java */
interface PrayerAlertsPlugin {
  plan(options: { plan: string }): Promise<void>;
  state(): Promise<AlarmState>;
  allowFullScreen(): Promise<void>;
  openBattery(): Promise<void>;
  test(alert: { kind: string; title: string; body: string }): Promise<void>;
  chooseAzan(): Promise<void>;
  removeAzan(): Promise<void>;
}
const prayerAlerts = registerPlugin<PrayerAlertsPlugin>('PrayerAlerts');

/** PrinterPlugin.java */
const printer = registerPlugin<{ print(options: { name: string }): Promise<void> }>('Printer');

/** BarsPlugin.java */
const bars = registerPlugin<{ color(options: { light?: string; dark?: string }): Promise<void> }>(
  'Bars',
);

/** LocationPlugin.java */
interface LocationPlugin {
  locate(): Promise<{ latitude: number; longitude: number }>;
  openMap(options: { place: string }): Promise<void>;
}
const location = registerPlugin<LocationPlugin>('Location');

/** DeviceCalendarPlugin.java */
interface DeviceCalendarPlugin {
  list(options: { ask: boolean }): Promise<{ calendars: DeviceCalendar[] }>;
  events(options: {
    calendars: readonly string[];
    from: number;
    to: number;
  }): Promise<{ events: DeviceEvent[] }>;
  open(event: DeviceEvent): Promise<void>;
  copies(): Promise<{ copies: DeviceCopy[] }>;
  rows(options: { links: readonly string[] }): Promise<{ rows: KnownRow[] }>;
  apply(options: {
    calendar?: string;
    link?: string;
    changes: readonly RowChange[];
  }): Promise<void>;
  addListener(event: 'changed', listener: () => void): Promise<PluginListenerHandle>;
}
const deviceCalendar = registerPlugin<DeviceCalendarPlugin>('DeviceCalendar');
const copyLog = createCopyLog(() => localStorage);
// Reading the rows and changing them must not mix with another change.
const oneByOne = createQueue();

export const platform: Platform = {
  showsOffline: false,
  texts: {
    storageFailed: 'storage.failed.app',
    settingsFailed: 'app.storage.app',
    backup: ['backup.hint.app'],
    privacy: [
      'privacy.local',
      'privacy.android',
      'privacy.android.permissions',
      'privacy.android.delete',
    ],
    reminders: {
      limit: 'reminders.limit.app',
      denied: 'reminders.denied.app',
      unsupported: 'reminders.denied.app',
    },
  },
  notifier: androidNotifier,
  files: {
    save: async (file) => (await files.save('data' in file ? await encoded(file) : file)).saved,
    share: async (file) => {
      await files.share(file);
      // Android does not tell what became of it.
      return true;
    },
    shareImage: async (file) => files.share(await encoded(file)),
    onIncoming(listener, most) {
      const take = async () => {
        const { name = '', data } = await files.take({ most });
        if (data === undefined) return;
        listener(new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], name));
      };
      const handle = files.addListener('incoming', () => void take().catch(() => listener(null)));
      return () => void handle.then((h) => h.remove());
    },
  },
  shareLink: ({ title, url }) => files.shareText({ text: `${title}\n${url}` }),
  autoBackup: {
    // Android answers with nothing at all if the user cancels.
    choose: async () => ((await backupFolder.choose()) as { folder?: string } | undefined)?.folder,
    write: async (file) => (await backupFolder.write(file)).names,
    remove: (names) => backupFolder.remove({ names }),
    forget: () => backupFolder.forget(),
  },
  apps: {
    installed: async (names) => (await files.installed({ names })).names,
    sendLink: ({ title, url }, app) => files.shareText({ text: `${title}\n${url}`, app }),
    sendImage: async (file, app) => files.share({ ...(await encoded(file)), app }),
  },
  copyText: (text) => navigator.clipboard.writeText(text),
  onLink(listener) {
    const handle = files.addListener('link', ({ address }) => listener(address));
    return () => void handle.then((h) => h.remove());
  },
  onText(listener) {
    const handle = files.addListener('text', listener);
    return () => void handle.then((h) => h.remove());
  },
  widget: {
    update: (content) => widget.update({ content: JSON.stringify(content) }),
    add: (kind) => widget.add({ kind }),
  },
  ticked: {
    list: async () => (await widget.ticked()).ticked,
    forget: (ticked) => widget.forgetTicked({ ticked }),
    subscribe(listener) {
      const handle = widget.addListener('ticked', listener);
      return () => void handle.then((h) => h.remove());
    },
  },
  prayerAlerts: {
    plan: (plan) => prayerAlerts.plan({ plan: JSON.stringify(plan) }),
    state: () => prayerAlerts.state(),
    allowFullScreen: () => prayerAlerts.allowFullScreen(),
    openBattery: () => prayerAlerts.openBattery(),
    test: (alert) => prayerAlerts.test(alert),
    chooseAzan: () => prayerAlerts.chooseAzan(),
    removeAzan: () => prayerAlerts.removeAzan(),
  },
  locate: () => location.locate(),
  print: (name) => printer.print({ name }),
  colorBars: (colors) => bars.color(colors ? { light: colors[0], dark: colors[1] } : {}),
  openMap: (place) => location.openMap({ place }),
  deviceCalendars: {
    list: async (ask) => (await deviceCalendar.list({ ask })).calendars,
    events: async (calendars, from, to) =>
      (await deviceCalendar.events({ calendars, from, to })).events,
    open: (event) => deviceCalendar.open(event),
    copies: () => oneByOne(async () => (await deviceCalendar.copies()).copies),
    write: (calendar, link, copy) =>
      oneByOne(async () => {
        const { rows } = await deviceCalendar.rows({ links: [link] });
        const changes = planCopy(rows, copy, copyLog.read(link));
        await deviceCalendar.apply({ calendar, link, changes });
        copyLog.save(link, writtenBy(copy));
      }),
    remove: (links) =>
      oneByOne(async () => {
        const { rows } = await deviceCalendar.rows({ links });
        await deviceCalendar.apply({ changes: rows.map(({ id }) => ({ id })) });
        for (const link of links) copyLog.save(link, {});
      }),
    onChange(listener) {
      const handle = deviceCalendar.addListener('changed', listener);
      return () => void handle.then((h) => h.remove());
    },
  },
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
