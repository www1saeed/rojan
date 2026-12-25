import { platform } from '@platform';
import { AppWindow, Bell, BookOpenCheck, Eye, Languages, Plus } from 'lucide-react';
import { CALENDAR_KINDS } from '@rojan/calendar-core';
import { bundledData } from '@rojan/calendar-data';
import { LOCALE_NAMES, LOCALES, type MessageKey } from '@rojan/localization';
import { BackupPanel } from '../BackupPanel';
import { CategoryEditor } from '../CategoryEditor';
import { Choice } from '../Choice';
import { useApp } from '../context';
import { DeviceCalendarPanel } from '../DeviceCalendarPanel';
import { ExchangePanel } from '../ExchangePanel';
import { ReminderStatus } from '../ReminderStatus';
import { PrayerPanel } from '../PrayerPanel';
import { PanelTitle } from '../PanelTitle';
import {
  DIGIT_STYLES,
  switchLanguage,
  TIME_ZONES,
  WEEK_STARTS,
  type Settings,
  OCCASION_GROUPS,
} from '../settings';

const TIME_ZONE_LABELS: Record<Settings['timeZone'], MessageKey> = {
  system: 'settings.timeZone.system',
  'Asia/Tehran': 'settings.timeZone.tehran',
};

function Choices<T extends string>(props: {
  label: string;
  values: readonly T[];
  options: readonly T[];
  name: (option: T) => string;
  onChange: (options: T[]) => void;
}) {
  const { label, values, options, name, onChange } = props;
  return (
    <fieldset className="setting">
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <label key={option}>
            <input
              type="checkbox"
              checked={values.includes(option)}
              onChange={(e) =>
                onChange(
                  options.filter((o) => (o === option ? e.target.checked : values.includes(o))),
                )
              }
            />
            {name(option)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsView({ onChange }: { onChange: (change: Partial<Settings>) => void }) {
  const { l10n, settings } = useApp();
  const others = CALENDAR_KINDS.filter((calendar) => calendar !== settings.primary);
  return (
    <>
      <h1 className="page-title">{l10n.text('view.settings')}</h1>
      <div className="settings">
        <div>
          <section className="panel">
            <PanelTitle icon={Languages}>{l10n.text('settings.general')}</PanelTitle>
            <Choice
              label={l10n.text('settings.language')}
              value={settings.locale}
              options={LOCALES}
              name={(locale) => LOCALE_NAMES[locale]}
              onChange={(locale) => onChange(switchLanguage(settings, locale))}
            />
            <Choice
              label={l10n.text('settings.primary')}
              value={settings.primary}
              options={CALENDAR_KINDS}
              name={(calendar) => l10n.text(`calendar.${calendar}`)}
              onChange={(primary) => onChange({ primary })}
            />
            <Choices
              label={l10n.text('settings.secondary')}
              values={settings.secondary}
              options={others}
              name={(calendar) => l10n.text(`calendar.${calendar}`)}
              // The main calendar stays in the list, so that it is shown again after a switch.
              onChange={(secondary) => onChange({ secondary: [...secondary, settings.primary] })}
            />
            <p className="hint">{l10n.text('settings.privacy')}</p>
          </section>
          <section className="panel">
            <PanelTitle icon={Eye}>{l10n.text('settings.display')}</PanelTitle>
            <Choice
              label={l10n.text('settings.digits')}
              value={settings.digits}
              options={DIGIT_STYLES}
              name={(digits) => l10n.text(`settings.digits.${digits}`)}
              onChange={(digits) => onChange({ digits })}
            />
            <Choice
              label={l10n.text('settings.weekStart')}
              value={settings.weekStart}
              options={WEEK_STARTS}
              name={(weekday) => l10n.weekday(weekday)}
              onChange={(weekStart) => onChange({ weekStart })}
            />
            <Choice
              label={l10n.text('settings.timeZone')}
              value={settings.timeZone}
              options={TIME_ZONES}
              name={(zone) => l10n.text(TIME_ZONE_LABELS[zone])}
              onChange={(timeZone) => onChange({ timeZone })}
            />
            <Choices
              label={l10n.text('settings.occasions')}
              values={settings.occasions}
              options={OCCASION_GROUPS}
              name={(group) => l10n.text(`occasions.${group}`)}
              onChange={(occasions) => onChange({ occasions })}
            />
          </section>
          <PrayerPanel onChange={onChange} />
          <CalendarDataStatus />
        </div>
        <div>
          <CategoryEditor />
          <section className="panel">
            <PanelTitle icon={Bell}>{l10n.text('reminders.title')}</PanelTitle>
            <ReminderStatus />
          </section>
          {platform.widget && (
            <section className="panel">
              <PanelTitle icon={AppWindow}>{l10n.text('widget.title')}</PanelTitle>
              <div>
                <button type="button" onClick={() => void platform.widget?.add()}>
                  <Plus size={18} aria-hidden="true" />
                  {l10n.text('widget.add')}
                </button>
                <p className="hint">{l10n.text('widget.hint')}</p>
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={settings.widgetEvent}
                  onChange={(e) => onChange({ widgetEvent: e.target.checked })}
                />{' '}
                {l10n.text('widget.event')}
              </label>
              <p className="hint">{l10n.text('widget.event.hint')}</p>
              <label>
                <input
                  type="checkbox"
                  checked={settings.widgetPrayer}
                  onChange={(e) => onChange({ widgetPrayer: e.target.checked })}
                />{' '}
                {l10n.text('widget.prayer')}
              </label>
              <p className="hint">
                {l10n.text(settings.prayerPlace ? 'widget.prayer.hint' : 'widget.prayer.place')}
              </p>
            </section>
          )}
          <DeviceCalendarPanel />
          <BackupPanel onSettings={onChange} />
          <ExchangePanel />
        </div>
      </div>
    </>
  );
}

function CalendarDataStatus() {
  const { l10n } = useApp();
  const { dataVersion, supportedRange, lunarMonths, sources } = bundledData;
  const official = lunarMonths.filter((month) => month.status === 'official').length;
  return (
    <section className="panel">
      <PanelTitle icon={BookOpenCheck}>{l10n.text('data.title')}</PanelTitle>
      <dl className="facts">
        <dt>{l10n.text('data.version')}</dt>
        <dd>{l10n.number(dataVersion)}</dd>
        <dt>{l10n.text('data.coverage')}</dt>
        <dd>
          {l10n.number(supportedRange.firstYear)}–{l10n.number(supportedRange.lastYear)} (
          {l10n.text('calendar.solar-hijri')})
        </dd>
        <dt>{l10n.text('data.lunar')}</dt>
        <dd>{official > 0 ? l10n.number(official) : l10n.text('data.lunar.none')}</dd>
      </dl>
      <h3>{l10n.text('data.sources')}</h3>
      <ul className="sources">
        {sources.map((source) => (
          <li key={source.id}>
            <a href={source.url} target="_blank" rel="noreferrer">
              <bdi>{source.name}</bdi>
            </a>{' '}
            <bdi>
              {source.publisher}, {source.license}
            </bdi>{' '}
            <span className="chip">{l10n.text(`data.${source.authority}`)}</span>
          </li>
        ))}
      </ul>
      <p className="hint">{l10n.text('occasions.unconfirmed')}</p>
    </section>
  );
}
