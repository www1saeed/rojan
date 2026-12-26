import type { CalendarEngine, DayNumber } from '@rojan/calendar-core';
import type { PersonalDataRepository } from '@rojan/event-engine';
import type { EventCopy } from '@rojan/ical';
import type { MessageKey } from '@rojan/localization';
import type { ReminderLog } from '../storage/reminder-log';
import type { Device } from '../install/device';
import type { SharedText } from '../into/shared';
import type { AlertPlan, PlannedAlert } from '../prayer-alerts';
import type { WidgetContent } from '../widget';
import type { Ticked } from '../tasks/ticked';
import type { PlannedReminder } from './planned';

export type NotificationState = NotificationPermission | 'unsupported';

export interface Notifier {
  state(): NotificationState;
  /** Calls back when the state may have changed. */
  subscribe(listener: () => void): () => void;
  /** Asks the user, once. */
  request(): Promise<void>;
  /** Shows a notification now. Never fails. */
  show(title: string, options: NotificationOptions): Promise<void>;
  /**
   * Hands over the coming reminders, so that they appear even when the app is closed, and the recent
   * ones to learn which of them the system never showed. Missing where that is impossible; then the
   * app calls "show" while it is open.
   */
  plan?(
    reminders: readonly PlannedReminder[],
    channel: string,
    /** For the reminders of tasks. */
    buttons: { readonly done: string; readonly later: string },
  ): Promise<readonly PlannedReminder[]>;
  /** The user has seen the past reminders of these events inside the app. */
  forget?(eventIds: readonly string[]): Promise<void>;
  /** Calls back with the day of a planned reminder that the user tapped. */
  onOpen?(listener: (day: DayNumber) => void): () => void;
}

export interface BackupsThere {
  readonly names: readonly string[];
  /** Empty if unknown. */
  readonly written: string;
}

export interface TextFile {
  readonly name: string;
  readonly text: string;
  /** Media type without parameters; the text is always UTF-8. */
  readonly type: string;
}

export interface ImageFile {
  readonly name: string;
  readonly type: 'image/png';
  readonly data: Blob;
}

export interface Files {
  /** Resolves with false if the user cancels. */
  save(file: TextFile | ImageFile): Promise<boolean>;
  /** Hands the file to another app. Missing where saving is enough. False if the user cancels. */
  share?(file: TextFile): Promise<boolean>;
  /** A picture is mostly meant for somebody else, so it is shared wherever that is possible. */
  shareImage?(file: ImageFile): Promise<unknown>;
  /** For one of many files in a row. Missing where each one needs a dialog. */
  saveAll?(file: ImageFile): Promise<unknown>;
  /** Missing where the clipboard takes no pictures. The picture may still be in the making. */
  copyImage?(picture: Promise<Blob>): Promise<void>;
  /**
   * Calls back with a calendar file that another app has handed over, or with null if it cannot be
   * read. At most "most" bytes and one more are read.
   */
  onIncoming?(listener: (file: File | null) => void, most: number): () => void;
  /** For a file field: which files to offer. Missing where the system may not know the types. */
  readonly accept?: Record<'backup' | 'calendar', string>;
}

export interface DeviceCalendar {
  readonly id: string;
  readonly name: string;
  readonly account: string;
  /** Whether events can be added. */
  readonly writable: boolean;
}

/** A copy of an event of Rojan in a calendar of the device. */
export interface DeviceCopy {
  /** ID of the event in Rojan. */
  readonly link: string;
  readonly calendarId: string;
  readonly calendar: string;
}

/** One occurrence of an event of another app. */
export interface DeviceEvent {
  readonly eventId: string;
  /** Milliseconds since 1970; for all-day events, midnight in UTC. */
  readonly begin: number;
  readonly end: number;
  readonly allDay: boolean;
  readonly title: string;
  readonly location: string;
  /** "#rrggbb" */
  readonly color: string;
  /** For a copy, the ID of the event in Rojan; otherwise empty. */
  readonly link: string;
}

export interface DeviceCalendars {
  /** Rejects without permission. Asks for it only if "ask" is set. */
  list(ask: boolean): Promise<readonly DeviceCalendar[]>;
  events(calendars: readonly string[], from: number, to: number): Promise<readonly DeviceEvent[]>;
  /** Shows the event in the app that the user has for calendars. */
  open(event: DeviceEvent): Promise<void>;
  copies(): Promise<readonly DeviceCopy[]>;
  /** Brings the copy of an event up to date, or adds it. */
  write(calendar: string, link: string, copy: EventCopy): Promise<void>;
  remove(links: readonly string[]): Promise<void>;
  /** Calls back when another app has changed something. */
  onChange(listener: () => void): () => void;
}

/** Puts the website on the home screen or among the programs. */
export interface Installer {
  device(): Device;
  /** Whether it runs as an app of its own now. */
  installed(): boolean;
  /** Whether the browser lets a button do it. */
  canAsk(): boolean;
  /** Calls back when that has changed. */
  subscribe(listener: () => void): () => void;
  ask(): Promise<void>;
}

/**
 * What differs between the website and the Android app. "@platform" stands for one of the two
 * implementations; Vite picks it when it builds.
 */
export interface AlarmState {
  /** Name of the file with the azan, if the user has chosen another than that of the app. */
  readonly azan?: string;
  readonly fullScreen: boolean;
  /** The system holds the app back, or its maker is known to do so. */
  readonly battery?: 'restricted' | 'maker';
}

export interface Platform {
  /** An app that never needs a connection has no reason to say that there is none. */
  readonly showsOffline: boolean;
  /** Texts that say where the data is and what can go wrong with it. */
  readonly texts: {
    readonly storageFailed: MessageKey;
    readonly settingsFailed: MessageKey;
    readonly backup: readonly MessageKey[];
    readonly privacy: readonly MessageKey[];
    readonly reminders: Record<'limit' | 'denied' | 'unsupported', MessageKey>;
  };
  readonly notifier: Notifier;
  readonly files: Files;
  /** Writes backups to a folder without asking each time. Missing in a browser. */
  readonly autoBackup?: {
    /** The user picks a folder. Resolves with its name, or with nothing if the user cancels. */
    choose(): Promise<string | undefined>;
    /**
     * Resolves with the names of all backups there, and the one that the new file really got.
     * Rejects if the folder is gone.
     */
    write(file: Pick<TextFile, 'name' | 'text'>): Promise<BackupsThere>;
    remove(names: readonly string[]): Promise<void>;
    /** The files stay. */
    forget(): Promise<void>;
  };
  /** Missing in the Android app, which is installed already. */
  readonly install?: Installer;
  /** Hands an address to another app. Missing where only copying makes sense. */
  shareLink?(link: { title: string; url: string }): Promise<void>;
  /** Other apps by their Android names. Missing in a browser, which cannot see them. */
  readonly apps?: {
    /** Which of these are there. "mailto:" stands for any app that takes such an address. */
    installed(names: readonly string[]): Promise<readonly string[]>;
    /** Hand something to one app. If it is gone, the list of all apps appears. */
    sendLink(link: { title: string; url: string }, app: string): Promise<void>;
    sendImage(file: ImageFile, app: string): Promise<void>;
  };
  copyText(text: string): Promise<void>;
  /** Calls back with an address of the website that the system has opened in the app. */
  onLink?(listener: (address: string) => void): () => void;
  /** Calls back with a text that another app has shared with Rojan. */
  onText?(listener: (shared: SharedText) => void): () => void;
  /** The widgets on the home screen, if there can be one. */
  readonly widget?: {
    update(content: WidgetContent): Promise<void>;
    /** Asks the home screen to add it. Some home screens cannot; then nothing happens. */
    add(kind: 'today' | 'month' | 'tasks'): Promise<void>;
  };
  /** What was ticked off in the widget or in a notification while the app was closed. */
  readonly ticked?: {
    list(): Promise<readonly Ticked[]>;
    /** These are stored now. */
    forget(ticked: readonly Ticked[]): Promise<void>;
    /** Calls back when something was ticked off while the app is running. */
    subscribe(listener: () => void): () => void;
  };
  /** Shows alerts for prayer times, also while the app is closed. Missing where that is impossible. */
  readonly prayerAlerts?: {
    /** Replaces everything planned before. */
    plan(plan: AlertPlan): Promise<void>;
    state(): Promise<AlarmState>;
    /** Opens the settings of the system, where the user can let an alarm take the whole screen. */
    allowFullScreen(): Promise<void>;
    /** Opens the battery settings of the app. */
    openBattery(): Promise<void>;
    /** Rings after ten seconds. */
    test(alert: Pick<PlannedAlert, 'kind' | 'title' | 'body'>): Promise<void>;
    /** The user picks a recording, or nothing. Rejects if it cannot be used. */
    chooseAzan(): Promise<void>;
    removeAzan(): Promise<void>;
  };
  /** The approximate location of the device. Asks the user first; rejects without an answer. */
  locate(): Promise<{ readonly latitude: number; readonly longitude: number }>;
  /** Opens the window for printing; the name is offered for a PDF. */
  print(name: string): Promise<void>;
  /** Colors what the system shows around the page, for light and dark screens; without colors, as usual. */
  colorBars?(colors?: readonly [light: string, dark: string]): Promise<void>;
  /** Shows a place in the map app of the user. Missing where a link to a website does. */
  openMap?(place: string): Promise<void>;
  /** The calendars of other apps, if the device shares them. */
  readonly deviceCalendars?: DeviceCalendars;
  /** Where the data of the user is kept. */
  createStorage(engine: CalendarEngine): {
    readonly personal: PersonalDataRepository;
    readonly reminders: ReminderLog;
  };
  /** Runs once, before the first render. */
  start(): void;
}
