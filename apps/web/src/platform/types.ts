import type { CalendarEngine } from '@rojan/calendar-core';
import type { PersonalDataRepository } from '@rojan/event-engine';
import type { MessageKey } from '@rojan/localization';
import type { ReminderLog } from '../storage/reminder-log';

/**
 * What differs between the website and the Android app. "@platform" stands for one of the two
 * implementations; Vite picks it when it builds.
 */
export interface Platform {
  /** An app that never needs a connection has no reason to say that there is none. */
  readonly showsOffline: boolean;
  /** Texts that say where the data is and what can go wrong with it. */
  readonly texts: {
    readonly storageFailed: MessageKey;
    readonly settingsFailed: MessageKey;
    readonly backup: readonly MessageKey[];
  };
  /** Where the data of the user is kept. */
  createStorage(engine: CalendarEngine): {
    readonly personal: PersonalDataRepository;
    readonly reminders: ReminderLog;
  };
  /** Runs once, before the first render. */
  start(): void;
}
