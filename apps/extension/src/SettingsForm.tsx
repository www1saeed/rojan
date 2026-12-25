import { CALENDAR_KINDS } from '@rojan/calendar-core';
import { LOCALE_NAMES, LOCALES, type MessageKey } from '@rojan/localization';
import { usePopup } from './context';
import { BADGES, DIGIT_STYLES, OCCASION_GROUPS, switchLanguage, TIME_ZONES } from './settings';

function Choice<T extends string>(props: {
  label: MessageKey;
  value: T;
  options: readonly T[];
  name: (option: T) => string;
  onChange: (option: T) => void;
}) {
  const { l10n } = usePopup();
  const { label, value, options, name, onChange } = props;
  return (
    <label>
      {l10n.text(label)}
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((option) => (
          <option key={option} value={option}>
            {name(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SettingsForm() {
  const { l10n, settings, change } = usePopup();
  const { occasions } = settings;
  return (
    <>
      <h1>{l10n.text('view.settings')}</h1>
      <div className="choices">
        <Choice
          label="settings.language"
          value={settings.locale}
          options={LOCALES}
          name={(locale) => LOCALE_NAMES[locale]}
          onChange={(locale) => change(switchLanguage(settings, locale))}
        />
        <Choice
          label="settings.primary"
          value={settings.primary}
          options={CALENDAR_KINDS}
          name={(calendar) => l10n.text(`calendar.${calendar}`)}
          onChange={(primary) => change({ ...settings, primary })}
        />
        <Choice
          label="settings.digits"
          value={settings.digits}
          options={DIGIT_STYLES}
          name={(digits) => l10n.text(`settings.digits.${digits}`)}
          onChange={(digits) => change({ ...settings, digits })}
        />
        <Choice
          label="settings.timeZone"
          value={settings.timeZone}
          options={TIME_ZONES}
          name={(zone) =>
            l10n.text(zone === 'system' ? 'settings.timeZone.system' : 'settings.timeZone.tehran')
          }
          onChange={(timeZone) => change({ ...settings, timeZone })}
        />
        <Choice
          label="extension.badge"
          value={settings.badge}
          options={BADGES}
          name={(badge) => l10n.text(badge === 'off' ? 'extension.badge.off' : `calendar.${badge}`)}
          onChange={(badge) => change({ ...settings, badge })}
        />
      </div>
      <fieldset>
        <legend>{l10n.text('settings.occasions')}</legend>
        {OCCASION_GROUPS.map((group) => (
          <label key={group}>
            <input
              type="checkbox"
              checked={occasions.includes(group)}
              onChange={(e) =>
                change({
                  ...settings,
                  occasions: OCCASION_GROUPS.filter((item) =>
                    item === group ? e.target.checked : occasions.includes(item),
                  ),
                })
              }
            />
            {l10n.text(`occasions.${group}`)}
          </label>
        ))}
      </fieldset>
      <p className="hint">{l10n.text('settings.privacy')}</p>
    </>
  );
}
