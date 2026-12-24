import type { DayNumber } from '@rojan/calendar-core';
import { createLocalizer, direction, pickLocale } from '@rojan/localization';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import brand from '../../../config/brand.json';
import { useOnline, useToday, useView, VIEWS } from './browser-state';
import { clampDay, eventCalendar } from './calendar';
import { AppContext, type AppState } from './context';
import { PeriodNavigation } from './PeriodNavigation';
import { createLocalSettingsRepository, defaultSettings, type Settings } from './settings';
import { ConverterView } from './views/ConverterView';
import { DayDetails } from './views/DayDetails';
import { MonthView } from './views/MonthView';
import { OccasionsView } from './views/OccasionsView';
import { SettingsView } from './views/SettingsView';
import { WeekView } from './views/WeekView';

const repository = createLocalSettingsRepository(() => window.localStorage);
const loadSettings = () => repository.load(defaultSettings(pickLocale(navigator.languages)));

export function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [storageFailed, setStorageFailed] = useState(false);
  // Until a day is chosen, the selection follows the current day.
  const [chosen, setChosen] = useState<DayNumber | null>(null);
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

  const state: AppState = {
    l10n,
    settings,
    today,
    selected: chosen ?? today,
    select: (day) => setChosen(clampDay(day)),
    occasions,
  };
  const hasPeriod = view === 'month' || view === 'week' || view === 'day' || view === 'occasions';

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
        {view === 'occasions' && <OccasionsView />}
        {view === 'converter' && <ConverterView />}
        {view === 'settings' && <SettingsView onChange={changeSettings} />}
      </main>
    </AppContext>
  );
}
