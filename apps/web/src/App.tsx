import type { DayNumber } from '@rojan/calendar-core';
import {
  occurrencesBetween,
  type PersonalChange,
  type PersonalOccurrence,
} from '@rojan/event-engine';
import { createLocalizer, direction, pickLocale } from '@rojan/localization';
import { useCallback, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import brand from '../../../config/brand.json';
import { useOnline, useToday, useView, VIEWS } from './browser-state';
import { clampDay, engine, eventCalendar } from './calendar';
import { AppContext, type AppState } from './context';
import { EventDialog } from './EventDialog';
import { PeriodNavigation } from './PeriodNavigation';
import { ReminderNotice } from './ReminderNotice';
import { useReminders } from './reminders';
import {
  createLocalSettingsRepository,
  defaultSettings,
  viewerZone,
  type Settings,
} from './settings';
import { createIndexedDbRepository } from './storage/indexed-db-repository';
import { lazyDatabase } from './storage/database';
import { createPersonalStore } from './storage/personal-store';
import { createReminderLog } from './storage/reminder-log';
import { AgendaView } from './views/AgendaView';
import { ConverterView } from './views/ConverterView';
import { DayDetails } from './views/DayDetails';
import { MonthView } from './views/MonthView';
import { OccasionsView } from './views/OccasionsView';
import { SettingsView } from './views/SettingsView';
import { WeekView } from './views/WeekView';

const repository = createLocalSettingsRepository(() => window.localStorage);
const loadSettings = () => repository.load(defaultSettings(pickLocale(navigator.languages)));

const DATABASE = 'rojan';
const database = lazyDatabase(DATABASE);
const personalStore = createPersonalStore(createIndexedDbRepository(engine, DATABASE, database));
const reminderLog = createReminderLog(DATABASE, database);

type OpenDialog = { readonly day: DayNumber } | { readonly occurrence: PersonalOccurrence };

export function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [storageFailed, setStorageFailed] = useState(false);
  // Until a day is chosen, the selection follows the current day.
  const [chosen, setChosen] = useState<DayNumber | null>(null);
  const personal = useSyncExternalStore(personalStore.subscribe, personalStore.getState);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState<{ text: string; undo?: PersonalChange } | null>(null);
  const today = useToday(settings.timeZone);
  const view = useView();
  const online = useOnline();
  const {
    needRefresh: [updateReady, setUpdateReady],
    updateServiceWorker,
  } = useRegisterSW();

  const { locale, digits, categories } = settings;
  const l10n = useMemo(() => createLocalizer(locale, digits), [locale, digits]);

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction(locale);
  }, [locale]);

  const changeSettings = (change: Partial<Settings>) => {
    const next = { ...settings, ...change };
    setSettings(next);
    setStorageFailed(!repository.save(next));
  };

  const occasions = useCallback(
    (first: DayNumber, last = first) =>
      eventCalendar.between(first, last).filter(({ event }) => categories.includes(event.category)),
    [categories],
  );

  const zone = viewerZone(settings);
  const { events, categories: ownCategories } = personal.data;
  const personalEvents = useCallback(
    (first: DayNumber, last = first) => occurrencesBetween(engine, events, first, last, zone),
    [events, zone],
  );

  const describe = useCallback(
    ({ firstDay, time }: PersonalOccurrence): string => {
      const date = l10n.date(engine.fromDayNumber(firstDay, settings.primary));
      return time ? `${date}, ${l10n.number(time.start)}` : date;
    },
    [l10n, settings.primary],
  );
  const reminders = useReminders({
    log: reminderLog,
    events,
    ready: personal.status === 'ready',
    zone,
    describe,
  });

  const change = async (next: PersonalChange, text: string): Promise<boolean> => {
    try {
      const undo = await personalStore.apply(next);
      setMessage({ text, undo });
      // Ask the browser not to clear the data when space runs low. It may refuse.
      if (next.events?.put?.length) void navigator.storage?.persist?.().catch(() => false);
      return true;
    } catch {
      setMessage({ text: l10n.text('storage.saveFailed') });
      return false;
    }
  };
  const undoChange = async (undo: PersonalChange) => {
    if (await change(undo, l10n.text('undo.done'))) setMessage({ text: l10n.text('undo.done') });
  };

  const state: AppState = {
    l10n,
    settings,
    today,
    selected: chosen ?? today,
    select: (day) => setChosen(clampDay(day)),
    occasions,
    personal,
    personalEvents,
    category: (id) => ownCategories.find((category) => category.id === id),
    change,
    createEvent: (day) => setDialog({ day }),
    openEvent: (occurrence) => setDialog({ occurrence }),
  };
  const hasPeriod = view !== 'converter' && view !== 'settings';

  return (
    <AppContext value={state}>
      <header className="app-header">
        <a className="brand" href="#month">
          <img src="./icon.svg" alt="" width="36" height="36" />
          <span>{locale === 'fa' ? brand.nativeName : brand.name}</span>
        </a>
        <nav aria-label={l10n.text('nav.views')}>
          {VIEWS.map((item) => (
            <a key={item} href={`#${item}`} aria-current={item === view ? 'page' : undefined}>
              {l10n.text(`view.${item}`)}
            </a>
          ))}
        </nav>
        {!online && <span className="chip">{l10n.text('app.offline')}</span>}
      </header>
      <div role="status">
        {updateReady && (
          <p className="notice">
            {l10n.text('app.update')}
            <button type="button" onClick={() => void updateServiceWorker(true)}>
              {l10n.text('app.update.apply')}
            </button>
            <button type="button" className="quiet" onClick={() => setUpdateReady(false)}>
              {l10n.text('app.update.later')}
            </button>
          </p>
        )}
        {message && (
          <p className="notice">
            {message.text}
            {message.undo && (
              <button type="button" onClick={() => void undoChange(message.undo!)}>
                {l10n.text('undo')}
              </button>
            )}
            <button type="button" className="quiet" onClick={() => setMessage(null)}>
              {l10n.text('dismiss')}
            </button>
          </p>
        )}
        <ReminderNotice reminders={reminders} describe={describe} />
        {personal.status === 'failed' && <p className="notice">{l10n.text('storage.failed')}</p>}
        {personal.unreadable > 0 && (
          <p className="notice">
            {l10n.text('storage.unreadable', { count: personal.unreadable })}
          </p>
        )}
        {storageFailed && <p className="notice">{l10n.text('app.storage')}</p>}
      </div>
      <main>
        {hasPeriod && <PeriodNavigation view={view} />}
        {view === 'month' && (
          <div className="month-layout">
            <MonthView />
            <DayDetails />
          </div>
        )}
        {view === 'week' && <WeekView />}
        {view === 'day' && <DayDetails />}
        {view === 'agenda' && <AgendaView key={state.selected} />}
        {view === 'occasions' && <OccasionsView />}
        {view === 'converter' && <ConverterView />}
        {view === 'settings' && <SettingsView onChange={changeSettings} />}
      </main>
      {dialog && (
        <EventDialog
          key={'day' in dialog ? 'new' : dialog.occurrence.event.id}
          {...dialog}
          onClose={() => setDialog(null)}
        />
      )}
    </AppContext>
  );
}
