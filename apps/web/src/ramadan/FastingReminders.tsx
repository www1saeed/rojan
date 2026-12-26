import { platform } from '@platform';
import { BellRing } from 'lucide-react';
import { AlertNeeds } from '../AlertNeeds';
import { Choice } from '../Choice';
import { useApp } from '../context';
import { to } from '../pages/addresses';
import { PanelTitle } from '../PanelTitle';
import { ReminderStatus } from '../ReminderStatus';
import { useScience } from '../science/use-science';
import { IFTAR_KINDS, SAHAR_KINDS, SAHAR_MINUTES } from '../settings';
import { TEXTS } from './texts';

/** Without the app for Android, there are only notifications, and only while the page is open. */
const quiet = <T extends string>(kinds: readonly T[]) =>
  platform.prayerAlerts ? kinds : kinds.filter((kind) => kind === 'off' || kind === 'notification');

export function FastingReminders() {
  const { settings, changeSettings } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { prayerPlace, saharAlert, iftarAlert } = settings;
  const nameOf = (kind: (typeof IFTAR_KINDS)[number] | 'alarm') =>
    l10n.text(`prayer.alert.kind.${kind}`);
  // A choice from a phone, seen on a computer
  const shown = <T extends string>(kind: T, kinds: readonly T[]) =>
    kinds.includes(kind) ? kind : ('notification' as T);
  const sahar = quiet(SAHAR_KINDS);
  const iftar = quiet(IFTAR_KINDS);
  const chosen = saharAlert.kind !== 'off' || iftarAlert !== 'off';
  return (
    <section className="panel ramadan-reminders">
      <PanelTitle icon={BellRing}>{text('reminders')}</PanelTitle>
      <p className="hint">{text('remindersHint')}</p>
      {!prayerPlace ? (
        <p>
          {text('remindersPlace')} <a href={to('settings', l10n.locale)}>{text('settings')}</a>
        </p>
      ) : (
        <>
          <Choice
            label={text('remindSahar')}
            value={shown(saharAlert.kind, sahar)}
            options={sahar}
            name={nameOf}
            onChange={(kind) => changeSettings({ saharAlert: { ...saharAlert, kind } })}
          />
          {saharAlert.kind !== 'off' && (
            <Choice
              label={text('remindBefore')}
              value={saharAlert.before}
              options={SAHAR_MINUTES}
              name={(minutes) =>
                minutes === 0
                  ? text('margin.0')
                  : l10n.text('prayer.alert.before.some', { minutes })
              }
              onChange={(before) => changeSettings({ saharAlert: { ...saharAlert, before } })}
            />
          )}
          <Choice
            label={text('remindIftar')}
            value={shown(iftarAlert, iftar)}
            options={iftar}
            name={nameOf}
            onChange={(kind) => changeSettings({ iftarAlert: kind })}
          />
          {chosen &&
            (platform.prayerAlerts ? (
              <AlertNeeds kinds={[saharAlert.kind, iftarAlert]} />
            ) : (
              <ReminderStatus />
            ))}
        </>
      )}
    </section>
  );
}
