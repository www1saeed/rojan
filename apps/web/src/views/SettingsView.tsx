import { Bell, BookOpenCheck, Eye, Languages } from 'lucide-react';
import { CALENDAR_KINDS } from '@rojan/calendar-core';
import { bundledData, EVENT_CATEGORIES } from '@rojan/calendar-data';
import { LOCALE_NAMES, LOCALES, type MessageKey } from '@rojan/localization';
import { BackupPanel } from '../BackupPanel';
import { CategoryEditor } from '../CategoryEditor';
import { useApp } from '../context';
import { ExchangePanel } from '../ExchangePanel';
import { ReminderStatus } from '../ReminderStatus';
import { PanelTitle } from '../PanelTitle';
import {
  DIGIT_STYLES,
  languageSettings,
  TIME_ZONES,
  WEEK_STARTS,
  type Settings,
} from '../settings';

const TIME_ZONE_LABELS: Record<Settings['timeZone'], MessageKey> = {
  system: 'settings.timeZone.system',
  'Asia/Tehran': 'settings.timeZone.tehran',
};

function Choice<T extends string | number>(props: {
  label: string;
  value: T;
  options: readonly T[];
  name: (option: T) => string;
  onChange: (option: T) => void;
}) {
  const { label, value, options, name, onChange } = props;
  return (
    <label className="setting">
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(options.find((o) => String(o) === e.target.value) ?? value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {name(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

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
              onChange={(locale) => onChange(languageSettings(locale))}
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
              label={l10n.text('settings.categories')}
              values={settings.categories}
              options={EVENT_CATEGORIES}
              name={(category) => l10n.text(`category.${category}`)}
              onChange={(categories) => onChange({ categories })}
            />
          </section>
          <CalendarDataStatus />
        </div>
        <div>
          <CategoryEditor />
          <section className="panel">
            <PanelTitle icon={Bell}>{l10n.text('reminders.title')}</PanelTitle>
            <ReminderStatus />
          </section>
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
