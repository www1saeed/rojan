import { RefreshCw, Smartphone, Undo2, X } from 'lucide-react';
import type { DayNumber } from '@rojan/calendar-core';
import {
  occurrencesBetween,
  type PersonalChange,
  type PersonalOccurrence,
  type Task,
} from '@rojan/event-engine';
import { createLocalizer, direction } from '@rojan/localization';
import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { platform } from '@platform';
import type { DeviceCopy } from './platform/types';
import {
  go,
  useAddressLocale,
  useOnline,
  useSubpage,
  useToday,
  useView,
  useZone,
} from './browser-state';
import { BackToTop } from './BackToTop';
import { clampDay, engine, eventCalendar } from './calendar';
import { AppContext, type AppState } from './context';
import { useDeviceEvents } from './device-calendars';
import { applyCopyUpdate, copyUpdate, type CopyUpdate } from './device-copies';
import { byTime, isFromDevice, withoutCopies } from './device-occurrence';
import { MAX_CALENDAR_FILE } from './calendar-file-size';
import { BackupNotice } from './backup/BackupNotice';
import { useAutoBackup } from './backup/use-auto-backup';
import type { SharedText } from './into/shared';
import brand from '../../../config/brand.json';
import { InstallNotice } from './install/InstallNotice';
import { ThemeHero } from './themes/ThemeHero';
import { NowruzNotice } from './nowruz/NowruzNotice';
import { PeriodNavigation } from './PeriodNavigation';
import { Footer } from './Footer';
import { Header } from './Header';
import { IconButton } from './IconButton';
import { ReminderNotice } from './ReminderNotice';
import { Tooltip } from './Tooltip';
import { titleOf } from './people/titles';
import { useReminders } from './reminders';
import {
  createLocalSettingsRepository,
  digitsFor,
  switchLanguage,
  type Settings,
  occasionGroup,
} from './settings';
import { metaOf } from './pages/meta';
import { manifestOf, to, type Target, type View } from './pages/addresses';
import { Explore } from './Explore';
import { later, laterDialog, type Later } from './later';
import { createPersonalStore } from './storage/personal-store';
import type { EventDraft } from './event-draft';
import { Countdowns } from './countdown/Countdowns';
import { withCountdown } from './countdown/model';
import { DayDetails } from './views/DayDetails';
import { MonthView } from './views/MonthView';
import { EMPTY_SEARCH } from './views/occasion-search';
import { dataIn } from './share/link';
import { taskEvents, taskOf } from './tasks/model';
import { useOpenAlerts } from './ramadan/use-open-alerts';
import { alertPlan } from './prayer-alerts';
import { useTicked } from './tasks/use-ticked';
import { widgetContent } from './widget';
import { WeekView } from './views/WeekView';
import { YearView } from './year/YearView';

const repository = createLocalSettingsRepository(() => window.localStorage);

const storage = platform.createStorage(engine);
const personalStore = createPersonalStore(storage.personal);

const WITHOUT_PERIOD: readonly View[] = [
  'converter',
  'settings',
  'about',
  'science',
  'history',
  'nowruz',
  'ramadan',
  'install',
  'calendar',
  'subscribe',
  'print',
  'birthdays',
  'age',
  'cards',
  'event',
  'tasks',
  'search',
];

const AboutView = later(async () => ({ default: (await import('./views/AboutView')).AboutView }));
const AgendaView = later(async () => ({
  default: (await import('./views/AgendaView')).AgendaView,
}));
const ConverterView = later(async () => ({
  default: (await import('./views/ConverterView')).ConverterView,
}));
const OccasionsView = later(async () => ({
  default: (await import('./views/OccasionsView')).OccasionsView,
}));
const SettingsView = later(async () => ({
  default: (await import('./views/SettingsView')).SettingsView,
}));
const EventDialog = laterDialog(async () => ({
  default: (await import('./EventDialog')).EventDialog,
}));
const PersonDialog = laterDialog(async () => ({
  default: (await import('./people/PersonDialog')).PersonDialog,
}));
const TaskDialog = laterDialog(async () => ({
  default: (await import('./tasks/TaskDialog')).TaskDialog,
}));
const ReceivedDialog = laterDialog(async () => ({
  default: (await import('./into/ReceivedDialog')).ReceivedDialog,
}));
const ScienceView = later(() => import('./science/ScienceView'));
const HistoryView = later(() => import('./history/HistoryView'));
const NowruzView = later(() => import('./nowruz/NowruzView'));
const RamadanView = later(() => import('./ramadan/RamadanView'));
const InstallView = later(() => import('./install/InstallView'));
const CalendarPage = later(() => import('./year/CalendarPage'));
const SubscribeView = later(() => import('./subscribe/SubscribeView'));
const AgeView = later(() => import('./dates/AgeView'));
const BirthdaysView = later(() => import('./people/BirthdaysView'));
const CardsView = later(() => import('./cards/CardsView'));
const SharedEventView = later(() => import('./share/SharedEventView'));
const SearchView = later(() => import('./find/SearchView'));
const TasksView = later(() => import('./tasks/TasksView'));
const PrintView = later(() => import('./print/PrintView'));
/** Those that need nothing from here. */
const LATER: Partial<Record<View, Later<object>>> = {
  about: AboutView,
  converter: ConverterView,
  science: ScienceView,
  history: HistoryView,
  nowruz: NowruzView,
  ramadan: RamadanView,
  install: InstallView,
  calendar: CalendarPage,
  subscribe: SubscribeView,
  print: PrintView,
  birthdays: BirthdaysView,
  age: AgeView,
  cards: CardsView,
  event: SharedEventView,
  tasks: TasksView,
  search: SearchView,
};

/** Loads what the first view needs, so that its text does not disappear for a moment. */
export async function prepare(view: View): Promise<void> {
  const found = {
    ...LATER,
    agenda: AgendaView,
    occasions: OccasionsView,
    settings: SettingsView,
  } as Partial<Record<View, Later<object>>>;
  await found[view]?.get().catch(() => undefined);
}

/** Loads what is likely to be needed next, once the page has nothing else to do. */
function prepareDialogs(): () => void {
  const load = () => {
    for (const { get } of [EventDialog, TaskDialog, PersonDialog, AgendaView]) {
      get().catch(() => undefined);
    }
  };
  // Safari does not tell when it is idle.
  const timer = window.setTimeout(load, 1500);
  return () => window.clearTimeout(timer);
}

interface Message {
  readonly text: string;
  readonly undo?: PersonalChange;
  /** Offers to change copies on the phone in the same way. */
  readonly copies?: CopyUpdate;
  /** Copies that are gone, but come back if the user wants to undo it. */
  readonly removed?: readonly DeviceCopy[];
}

type OpenDialog =
  | { readonly day: DayNumber; readonly draft?: EventDraft }
  | { readonly occurrence: PersonalOccurrence }
  | { readonly task: Partial<Task> };

export function App({ initial }: { initial: Settings }) {
  const [stored, setSettings] = useState(initial);
  const latestSettings = useRef(stored);
  const [storageFailed, setStorageFailed] = useState(false);
  // Until a day is chosen, the selection follows the current day.
  const [chosen, setChosen] = useState<DayNumber | null>(null);
  const personal = useSyncExternalStore(personalStore.subscribe, personalStore.getState);
  const [occasionSearch, setOccasionSearch] = useState(EMPTY_SEARCH);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  // A link to a German page shows it in German, whatever language the calendar has.
  const asked = useAddressLocale();
  const settings = useMemo(
    () =>
      asked && asked !== stored.locale ? { ...stored, ...switchLanguage(stored, asked) } : stored,
    [stored, asked],
  );
  useEffect(prepareDialogs, []);
  const today = useToday(settings.timeZone);
  const view = useView();
  const subpage = useSubpage();
  const target = (subpage ? `${view}/${subpage}` : view) as Target;
  const online = useOnline();
  const {
    needRefresh: [updateReady, setUpdateReady],
    updateServiceWorker,
  } = useRegisterSW();

  const { locale, digits, occasions: groups } = settings;
  const l10n = useMemo(() => createLocalizer(locale, digits), [locale, digits]);

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction(locale);
    document.title = metaOf(target, locale).title;
    // So that the app on the home screen begins in the language in which it was added.
    const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (manifest) manifest.href = manifestOf(locale);
  }, [locale, target]);

  // A view starts at its top, wherever the last one was scrolled to.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [view, subpage]);

  const changeSettings = useCallback((change: Partial<Settings>) => {
    // A change can come late, for example after a search for the location.
    const next = { ...latestSettings.current, ...change };
    latestSettings.current = next;
    setSettings(next);
    setStorageFailed(!repository.save(next));
  }, []);

  const { prayerPlace } = settings;
  useEffect(() => {
    if (!prayerPlace || prayerPlace.names || prayerPlace.near !== undefined) return;
    // The location of the device gets the name of its city; the list is large.
    void import('@rojan/prayer-times/cities').then(
      ({ nearestCity }) => {
        if (latestSettings.current.prayerPlace !== prayerPlace) return;
        const near = nearestCity(prayerPlace)?.names ?? null;
        changeSettings({ prayerPlace: { ...prayerPlace, near } });
      },
      () => undefined,
    );
  }, [prayerPlace, changeSettings]);

  const changeLocale = (next: Settings['locale']) => {
    changeSettings(switchLanguage(latestSettings.current, next));
    // What a link holds stays, in every language.
    go(view === 'event' ? window.location.href : to(target, next), true);
  };

  const occasions = useCallback(
    (first: DayNumber, last = first) =>
      eventCalendar
        .between(first, last)
        .filter(({ event }) => groups.includes(occasionGroup(event))),
    [groups],
  );

  const zone = useZone(settings);
  const { events, categories: ownCategories, tasks } = personal.data;
  // Tasks with a day are shown and reminded of like events, but they are not in the lists of events.
  const withTasks = useMemo(() => [...events, ...taskEvents(tasks)], [events, tasks]);
  const { occurrences: deviceEvents, need: needEvents } = useDeviceEvents(
    zone,
    l10n.text('device.untitled'),
  );
  const ownIds = useMemo(() => new Set(events.map(({ id }) => id)), [events]);
  const personalEvents = useCallback(
    (first: DayNumber, last = first) => {
      const own = occurrencesBetween(engine, withTasks, first, last, zone);
      const near = deviceEvents.filter((o) => o.firstDay <= last && o.lastDay >= first);
      const others = withoutCopies(own, near, ownIds);
      return others.length > 0 ? [...own, ...others].sort(byTime) : own;
    },
    [withTasks, ownIds, deviceEvents, zone],
  );

  const describe = useCallback(
    ({ firstDay, time }: PersonalOccurrence): string => {
      const date = l10n.date(engine.fromDayNumber(firstDay, settings.primary));
      return time ? `${date}${l10n.text('list.separator')}${l10n.number(time.start)}` : date;
    },
    [l10n, settings.primary],
  );
  const titled = useCallback((found: PersonalOccurrence) => titleOf(l10n, found), [l10n]);
  const buttons = useMemo(
    () => ({ done: l10n.text('reminders.done'), later: l10n.text('reminders.later') }),
    [l10n],
  );
  const reminders = useReminders({
    titled,
    log: storage.reminders,
    events: withTasks,
    ready: personal.status === 'ready',
    zone,
    describe,
    channel: l10n.text('reminders.title'),
    buttons,
  });
  useEffect(
    () =>
      platform.notifier.onOpen?.((day) => {
        setChosen(clampDay(day));
        go(to('day', latestSettings.current.locale));
      }),
    [],
  );

  useEffect(
    () =>
      platform.onLink?.((address) => {
        const data = dataIn(address);
        if (data) go(`#event/${data}`);
      }),
    [],
  );

  const [received, setReceived] = useState<SharedText>();
  useEffect(
    () =>
      platform.onText?.((shared) => {
        // Somebody may pass on a link that was made with Rojan.
        const data = shared.text.includes(brand.url) ? dataIn(shared.text) : undefined;
        if (data) go(`#event/${data}`);
        else setReceived(shared);
      }),
    [],
  );

  const [incoming, setIncoming] = useState<AppState['incoming']>();
  useEffect(
    () =>
      platform.files.onIncoming?.((file) => {
        setIncoming({ file });
        go(to('settings', latestSettings.current.locale));
      }, MAX_CALENDAR_FILE),
    [],
  );

  const loading = personal.status === 'loading';
  useEffect(() => {
    if (loading || !platform.widget) return;
    const content = widgetContent(settings, occasions, withTasks, today, tasks);
    platform.widget.update(content).catch(() => undefined);
    // The texts of events depend on the zone as well.
  }, [loading, settings, occasions, withTasks, tasks, today, zone]);

  useOpenAlerts(settings, today);
  useEffect(() => {
    const plan = alertPlan(settings, today, Date.now());
    platform.prayerAlerts?.plan(plan).catch(() => undefined);
  }, [settings, today]);

  const store = async (
    next: PersonalChange,
    text: string,
    canUndo: boolean,
    removed: readonly DeviceCopy[] = [],
  ): Promise<boolean> => {
    try {
      const undo = await personalStore.apply(next);
      const shown: Message = canUndo ? { text, undo } : { text };
      setMessage(shown);
      platform.deviceCalendars
        ?.copies()
        .then((found) => {
          const copies = copyUpdate(next, [...found, ...removed], events);
          if (copies) setMessage((current) => (current === shown ? { ...shown, copies } : current));
        })
        // Without the permission, there are no copies.
        .catch(() => undefined);
      // Ask the browser not to clear the data when space runs low. It may refuse.
      if (next.events?.put?.length) void navigator.storage?.persist?.().catch(() => false);
      return true;
    } catch {
      setMessage({ text: l10n.text('storage.saveFailed') });
      return false;
    }
  };
  const change = (next: PersonalChange, text: string) => store(next, text, true);
  useTicked({
    ready: personal.status === 'ready' && !(dialog && 'task' in dialog),
    data: personal.data,
    zone,
    store: (next, titles) => {
      const title = titles.join(l10n.text('list.separator'));
      return change(next, l10n.text('reminders.ticked', { title }));
    },
  });
  // With unreadable entries, a new backup would be worse than the older ones.
  useAutoBackup({
    ready: personal.status === 'ready' && personal.unreadable === 0,
    data: personal.data,
    settings: stored,
  });
  const updateCopies = async ({ copies, ...message }: Message) => {
    if (!copies) return;
    // Without the button, so that nobody presses it twice.
    const shown: Message = { ...message, removed: copies.remove };
    setMessage(shown);
    // Something else may have happened meanwhile.
    const show = (next: Message) =>
      setMessage((current) => (current === shown ? { ...shown, ...next } : current));
    try {
      await applyCopyUpdate(platform.deviceCalendars!, copies, today, l10n);
      show({ text: l10n.text('device.copy.followed') });
    } catch {
      show({ text: l10n.text('device.copy.failed'), copies });
    }
  };

  const state: AppState = {
    l10n,
    l10nFor: (calendar) => createLocalizer(locale, digitsFor(settings, calendar)),
    settings,
    changeSettings,
    today,
    selected: chosen ?? today,
    select: (day) => setChosen(clampDay(day)),
    occasions,
    personal,
    personalEvents,
    needEvents,
    category: (id) => ownCategories.find((category) => category.id === id),
    incoming,
    incomingShown: () => setIncoming(undefined),
    change,
    createEvent: (day, draft) => setDialog({ day, ...(draft ? { draft } : {}) }),
    openEvent: (occurrence) => {
      const task = taskOf(occurrence.event, personal.data);
      if (task) setDialog({ task });
      else if (!isFromDevice(occurrence)) setDialog({ occurrence });
      else {
        platform.deviceCalendars
          ?.open(occurrence.device)
          .catch(() => setMessage({ text: l10n.text('device.open.failed') }));
      }
    },
    openTask: (task) => setDialog({ task }),
  };
  const hasPeriod = !WITHOUT_PERIOD.includes(view);
  const Other = LATER[view];

  return (
    <AppContext value={state}>
      <Header view={view} offline={platform.showsOffline && !online} />
      <div role="status" className="notices">
        {updateReady && (
          <p className="notice">
            <RefreshCw size={18} aria-hidden="true" />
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
          <p className="notice toast">
            <span>{message.text}</span>
            {message.undo && (
              <button
                type="button"
                onClick={() =>
                  void store(message.undo!, l10n.text('undo.done'), false, message.removed)
                }
              >
                <Undo2 size={16} aria-hidden="true" />
                {l10n.text('undo')}
              </button>
            )}
            {message.copies && (
              <button type="button" onClick={() => void updateCopies(message)}>
                <Smartphone size={16} aria-hidden="true" />
                {l10n.text('device.copy.follow')}
              </button>
            )}
            <IconButton icon={X} label={l10n.text('dismiss')} onClick={() => setMessage(null)} />
          </p>
        )}
        <ReminderNotice reminders={reminders} describe={describe} />
        {personal.status === 'failed' && (
          <p className="notice">{l10n.text(platform.texts.storageFailed)}</p>
        )}
        {personal.unreadable > 0 && (
          <p className="notice">
            {l10n.text('storage.unreadable', { count: personal.unreadable })}
          </p>
        )}
        {storageFailed && <p className="notice">{l10n.text(platform.texts.settingsFailed)}</p>}
      </div>
      <main>
        {hasPeriod && <PeriodNavigation view={view} />}
        {view === 'month' && (
          <>
            <ThemeHero />
            <NowruzNotice onChange={changeSettings} />
            <Countdowns onChange={changeSettings} />
            <InstallNotice onChange={changeSettings} />
            <BackupNotice />
            <div className="month-layout">
              <MonthView />
              <DayDetails />
            </div>
            <Explore />
          </>
        )}
        {view === 'year' && <YearView />}
        {view === 'week' && <WeekView />}
        {view === 'day' && <DayDetails />}
        <Suspense fallback={<p role="status">…</p>}>
          {view === 'agenda' && <AgendaView.Show key={state.selected} />}
          {view === 'occasions' && (
            <OccasionsView.Show search={occasionSearch} onSearch={setOccasionSearch} />
          )}
          {view === 'settings' && <SettingsView.Show onChange={changeSettings} />}
          {Other && <Other.Show />}
        </Suspense>
      </main>
      <Footer onLocale={changeLocale} />
      <BackToTop />
      <Tooltip />
      <Suspense fallback={null}>
        {/* An open form comes first, because it may hold something that is not stored. */}
        {received && !dialog && personal.status === 'ready' && (
          <ReceivedDialog.Show
            key={`${received.title}\n${received.text}`}
            shared={received}
            onClose={() => setReceived(undefined)}
          />
        )}
        {dialog &&
          ('task' in dialog ? (
            <TaskDialog.Show task={dialog.task} onClose={() => setDialog(null)} />
          ) : 'occurrence' in dialog && dialog.occurrence.event.person ? (
            <PersonDialog.Show
              key={dialog.occurrence.event.id}
              event={dialog.occurrence.event}
              onClose={() => setDialog(null)}
            />
          ) : (
            <EventDialog.Show
              key={'day' in dialog ? 'new' : dialog.occurrence.event.id}
              {...dialog}
              onCountdown={(id, shown) =>
                changeSettings({ countdowns: withCountdown(settings.countdowns, id, shown) })
              }
              onClose={() => setDialog(null)}
            />
          ))}
      </Suspense>
    </AppContext>
  );
}
