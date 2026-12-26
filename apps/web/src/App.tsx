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
  lazy,
  type ComponentType,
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
import { AppContext, useApp, type AppState } from './context';
import { useDeviceEvents } from './device-calendars';
import { applyCopyUpdate, copyUpdate, type CopyUpdate } from './device-copies';
import { byTime, isFromDevice, withoutCopies } from './device-occurrence';
import { EventDialog } from './EventDialog';
import { MAX_CALENDAR_FILE } from './ImportPanel';
import { InstallNotice } from './install/InstallNotice';
import { ThemeHero } from './themes/ThemeHero';
import { NowruzNotice } from './nowruz/NowruzNotice';
import { PeriodNavigation } from './PeriodNavigation';
import { Footer } from './Footer';
import { Header } from './Header';
import { IconButton } from './IconButton';
import { ReminderNotice } from './ReminderNotice';
import { Tooltip } from './Tooltip';
import { PersonDialog } from './people/PersonDialog';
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
import { createPersonalStore } from './storage/personal-store';
import { AboutView } from './views/AboutView';
import { AgendaView } from './views/AgendaView';
import { ConverterView } from './views/ConverterView';
import type { EventDraft } from './event-draft';
import { Countdowns } from './countdown/Countdowns';
import { withCountdown } from './countdown/model';
import { DayDetails } from './views/DayDetails';
import { MonthView } from './views/MonthView';
import { EMPTY_SEARCH, OccasionsView } from './views/OccasionsView';
import { SettingsView } from './views/SettingsView';
import { dataIn } from './share/link';
import { taskEvents, taskOf } from './tasks/model';
import { TaskDialog } from './tasks/TaskDialog';
import { useOpenAlerts } from './ramadan/use-open-alerts';
import { alertPlan } from './prayer-alerts';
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
const LATER: Partial<Record<View, ReturnType<typeof later>>> = {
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

/** A view that is large, and not needed for the calendar itself. */
function later(load: () => Promise<{ default: ComponentType }>) {
  let Loaded: ComponentType | undefined;
  const get = () =>
    load().then((found) => {
      Loaded = found.default;
      return found;
    });
  // The file can be missing, without a connection or after an update of the website.
  const Lazy = lazy(() => get().catch(() => ({ default: NotLoaded })));
  function Shown() {
    // Decided once: with another component, the view would begin again and forget what was entered.
    const [Content] = useState<ComponentType>(() => Loaded ?? Lazy);
    return <Content />;
  }
  return { get, show: () => <Shown /> };
}

/** Loads what the first view needs, so that its text does not disappear for a moment. */
export async function prepare(view: View): Promise<void> {
  await LATER[view]?.get().catch(() => undefined);
}

function NotLoaded() {
  const { l10n } = useApp();
  return (
    <div className="empty">
      <p role="alert">{l10n.text('load.failed')}</p>
      <button type="button" onClick={() => window.location.reload()}>
        {l10n.text('load.again')}
      </button>
    </div>
  );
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
  const reminders = useReminders({
    titled,
    log: storage.reminders,
    events: withTasks,
    ready: personal.status === 'ready',
    zone,
    describe,
    channel: l10n.text('reminders.title'),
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
    const content = widgetContent(settings, occasions, withTasks, today);
    platform.widget.update(content).catch(() => undefined);
    // The texts of events depend on the zone as well.
  }, [loading, settings, occasions, withTasks, today, zone]);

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
        {view === 'agenda' && <AgendaView key={state.selected} />}
        {view === 'occasions' && (
          <OccasionsView search={occasionSearch} onSearch={setOccasionSearch} />
        )}
        {view === 'converter' && <ConverterView />}
        {view === 'settings' && <SettingsView onChange={changeSettings} />}
        {view === 'about' && <AboutView />}
        {LATER[view] && <Suspense fallback={<p role="status">…</p>}>{LATER[view].show()}</Suspense>}
      </main>
      <Footer onLocale={changeLocale} />
      <BackToTop />
      <Tooltip />
      {dialog &&
        ('task' in dialog ? (
          <TaskDialog task={dialog.task} onClose={() => setDialog(null)} />
        ) : 'occurrence' in dialog && dialog.occurrence.event.person ? (
          <PersonDialog
            key={dialog.occurrence.event.id}
            event={dialog.occurrence.event}
            onClose={() => setDialog(null)}
          />
        ) : (
          <EventDialog
            key={'day' in dialog ? 'new' : dialog.occurrence.event.id}
            {...dialog}
            onCountdown={(id, shown) =>
              changeSettings({ countdowns: withCountdown(settings.countdowns, id, shown) })
            }
            onClose={() => setDialog(null)}
          />
        ))}
    </AppContext>
  );
}
