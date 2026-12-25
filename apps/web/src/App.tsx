import {
  ArrowLeftRight,
  CalendarDays,
  CalendarRange,
  Info,
  Landmark,
  ListTodo,
  Orbit,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Undo2,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { DayNumber } from '@rojan/calendar-core';
import {
  occurrencesBetween,
  type PersonalChange,
  type PersonalOccurrence,
} from '@rojan/event-engine';
import { createLocalizer, direction } from '@rojan/localization';
import {
  lazy,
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
import brand from '../../../config/brand.json';
import { useOnline, useSubpage, useToday, useView, useZone, type View } from './browser-state';
import { BackToTop } from './BackToTop';
import { clampDay, engine, eventCalendar } from './calendar';
import { AppContext, useApp, type AppState } from './context';
import { useDeviceEvents } from './device-calendars';
import { applyCopyUpdate, copyUpdate, type CopyUpdate } from './device-copies';
import { byTime, isFromDevice, withoutCopies } from './device-occurrence';
import { EventDialog } from './EventDialog';
import { MAX_CALENDAR_FILE } from './ImportPanel';
import { PeriodNavigation } from './PeriodNavigation';
import { Footer } from './Footer';
import { IconButton } from './IconButton';
import { ReminderNotice } from './ReminderNotice';
import { Tooltip } from './Tooltip';
import { useReminders } from './reminders';
import {
  createLocalSettingsRepository,
  defaultSettings,
  digitsFor,
  switchLanguage,
  type Settings,
  occasionGroup,
} from './settings';
import { Explore } from './Explore';
import { createPersonalStore } from './storage/personal-store';
import { AboutView } from './views/AboutView';
import { AgendaView } from './views/AgendaView';
import { ConverterView } from './views/ConverterView';
import { DayDetails } from './views/DayDetails';
import { MonthView } from './views/MonthView';
import { EMPTY_SEARCH, OccasionsView } from './views/OccasionsView';
import { SettingsView } from './views/SettingsView';
import { alertPlan } from './prayer-alerts';
import { widgetContent } from './widget';
import { WeekView } from './views/WeekView';

const repository = createLocalSettingsRepository(() => window.localStorage);
const loadSettings = () => repository.load(defaultSettings());

const storage = platform.createStorage(engine);
const personalStore = createPersonalStore(storage.personal);

const VIEW_ICONS: Record<View, LucideIcon> = {
  month: CalendarDays,
  week: CalendarRange,
  day: Sun,
  agenda: ListTodo,
  occasions: Sparkles,
  converter: ArrowLeftRight,
  settings: SlidersHorizontal,
  about: Info,
  science: Orbit,
  history: Landmark,
};
/** On small screens these are at the bottom, within reach of the thumb. */
const MAIN_VIEWS: readonly View[] = ['month', 'week', 'day', 'agenda'];
const MORE_VIEWS: readonly View[] = ['occasions', 'converter', 'settings'];
const WITHOUT_PERIOD: readonly View[] = ['converter', 'settings', 'about', 'science', 'history'];

/** Large, and not needed for the calendar itself. */
const ScienceView = lazy(() =>
  // The file can be missing, without a connection or after an update of the website.
  import('./science/ScienceView').catch(() => ({ default: NotLoaded })),
);
const HistoryView = lazy(() =>
  import('./history/HistoryView').catch(() => ({ default: NotLoaded })),
);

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

function ViewLink({ view, current, label }: { view: View; current: View; label: string }) {
  const Icon = VIEW_ICONS[view];
  return (
    <a href={`#${view}`} aria-current={view === current ? 'page' : undefined} data-tip={label}>
      <Icon size={20} aria-hidden="true" />
      <span className="label">{label}</span>
    </a>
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

type OpenDialog = { readonly day: DayNumber } | { readonly occurrence: PersonalOccurrence };

export function App() {
  const [settings, setSettings] = useState(loadSettings);
  const latestSettings = useRef(settings);
  const [storageFailed, setStorageFailed] = useState(false);
  // Until a day is chosen, the selection follows the current day.
  const [chosen, setChosen] = useState<DayNumber | null>(null);
  const personal = useSyncExternalStore(personalStore.subscribe, personalStore.getState);
  const [occasionSearch, setOccasionSearch] = useState(EMPTY_SEARCH);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const today = useToday(settings.timeZone);
  const view = useView();
  const subpage = useSubpage();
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
    document.title = locale === 'fa' ? brand.nativeName : brand.name;
  }, [locale]);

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

  const changeLocale = (next: Settings['locale']) => changeSettings(switchLanguage(settings, next));

  const occasions = useCallback(
    (first: DayNumber, last = first) =>
      eventCalendar
        .between(first, last)
        .filter(({ event }) => groups.includes(occasionGroup(event))),
    [groups],
  );

  const zone = useZone(settings);
  const { events, categories: ownCategories } = personal.data;
  const { occurrences: deviceEvents, need: needEvents } = useDeviceEvents(
    zone,
    l10n.text('device.untitled'),
  );
  const ownIds = useMemo(() => new Set(events.map(({ id }) => id)), [events]);
  const personalEvents = useCallback(
    (first: DayNumber, last = first) => {
      const own = occurrencesBetween(engine, events, first, last, zone);
      const near = deviceEvents.filter((o) => o.firstDay <= last && o.lastDay >= first);
      const others = withoutCopies(own, near, ownIds);
      return others.length > 0 ? [...own, ...others].sort(byTime) : own;
    },
    [events, ownIds, deviceEvents, zone],
  );

  const describe = useCallback(
    ({ firstDay, time }: PersonalOccurrence): string => {
      const date = l10n.date(engine.fromDayNumber(firstDay, settings.primary));
      return time ? `${date}${l10n.text('list.separator')}${l10n.number(time.start)}` : date;
    },
    [l10n, settings.primary],
  );
  const reminders = useReminders({
    log: storage.reminders,
    events,
    ready: personal.status === 'ready',
    zone,
    describe,
    channel: l10n.text('reminders.title'),
  });
  useEffect(
    () =>
      platform.notifier.onOpen?.((day) => {
        setChosen(clampDay(day));
        window.location.hash = 'day';
      }),
    [],
  );

  const [incoming, setIncoming] = useState<AppState['incoming']>();
  useEffect(
    () =>
      platform.files.onIncoming?.((file) => {
        setIncoming({ file });
        window.location.hash = 'settings';
      }, MAX_CALENDAR_FILE),
    [],
  );

  const loading = personal.status === 'loading';
  useEffect(() => {
    if (loading || !platform.widget) return;
    const content = widgetContent(settings, occasions, events, today);
    platform.widget.update(content).catch(() => undefined);
    // The texts of events depend on the zone as well.
  }, [loading, settings, occasions, events, today, zone]);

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
      await applyCopyUpdate(platform.deviceCalendars!, copies, today);
      show({ text: l10n.text('device.copy.followed') });
    } catch {
      show({ text: l10n.text('device.copy.failed'), copies });
    }
  };

  const state: AppState = {
    l10n,
    l10nFor: (calendar) => createLocalizer(locale, digitsFor(settings, calendar)),
    settings,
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
    createEvent: (day) => setDialog({ day }),
    openEvent: (occurrence) => {
      if (!isFromDevice(occurrence)) setDialog({ occurrence });
      else {
        platform.deviceCalendars
          ?.open(occurrence.device)
          .catch(() => setMessage({ text: l10n.text('device.open.failed') }));
      }
    },
  };
  const hasPeriod = !WITHOUT_PERIOD.includes(view);

  return (
    <AppContext value={state}>
      <header className="app-header">
        <a className="brand" href="#month">
          <img src="./logo.svg" alt="" width="38" height="40" />
          <span>{locale === 'fa' ? brand.nativeName : brand.name}</span>
        </a>
        <nav className="nav-main" aria-label={l10n.text('nav.views')}>
          {MAIN_VIEWS.map((item) => (
            <ViewLink key={item} view={item} current={view} label={l10n.text(`view.${item}`)} />
          ))}
        </nav>
        {platform.showsOffline && !online && (
          <span className="chip offline">
            <WifiOff size={14} aria-hidden="true" />
            <span className="label">{l10n.text('app.offline')}</span>
          </span>
        )}
        <nav className="nav-more" aria-label={l10n.text('nav.more')}>
          {MORE_VIEWS.map((item) => (
            <ViewLink key={item} view={item} current={view} label={l10n.text(`view.${item}`)} />
          ))}
        </nav>
      </header>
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
            <div className="month-layout">
              <MonthView />
              <DayDetails />
            </div>
            <Explore />
          </>
        )}
        {view === 'week' && <WeekView />}
        {view === 'day' && <DayDetails />}
        {view === 'agenda' && <AgendaView key={state.selected} />}
        {view === 'occasions' && (
          <OccasionsView search={occasionSearch} onSearch={setOccasionSearch} />
        )}
        {view === 'converter' && <ConverterView />}
        {view === 'settings' && <SettingsView onChange={changeSettings} />}
        {view === 'about' && <AboutView />}
        {(view === 'science' || view === 'history') && (
          <Suspense fallback={<p role="status">…</p>}>
            {view === 'science' ? <ScienceView /> : <HistoryView />}
          </Suspense>
        )}
      </main>
      <Footer onLocale={changeLocale} />
      <BackToTop />
      <Tooltip />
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
