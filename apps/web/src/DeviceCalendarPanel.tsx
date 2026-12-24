import { platform } from '@platform';
import { Smartphone } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useApp } from './context';
import { chooseDeviceCalendars, useChosenCalendars } from './device-calendars';
import { PanelTitle } from './PanelTitle';
import type { DeviceCalendar, DeviceCalendars } from './platform/types';

/** Calendars that other apps keep on the phone, for example those of a Google account. */
export function DeviceCalendarPanel() {
  const { l10n } = useApp();
  const device = platform.deviceCalendars;
  const panel = useRef<HTMLElement>(null);
  if (!device) return null;
  return (
    <section className="panel" ref={panel} tabIndex={-1} aria-label={l10n.text('device.title')}>
      <PanelTitle icon={Smartphone}>{l10n.text('device.title')}</PanelTitle>
      <Calendars
        device={device}
        // The pressed button disappears.
        onAllowed={() => panel.current?.focus({ preventScroll: true })}
      />
    </section>
  );
}

function Calendars({ device, onAllowed }: { device: DeviceCalendars; onAllowed: () => void }) {
  const { l10n } = useApp();
  const chosen = useChosenCalendars();
  const [calendars, setCalendars] = useState<readonly DeviceCalendar[] | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    const load = () =>
      void device
        .list(false)
        .then(setCalendars)
        .catch(() => setCalendars(null));
    load();
    return device.onChange(load);
  }, [device]);

  const ask = async () => {
    try {
      setCalendars(await device.list(true));
      setDenied(false);
      onAllowed();
    } catch {
      setDenied(true);
    }
  };

  if (!calendars) {
    return (
      <div>
        <button type="button" onClick={() => void ask()}>
          <Smartphone size={18} aria-hidden="true" />
          {l10n.text('device.ask')}
        </button>
        <p className="hint" role="status">
          {l10n.text(denied ? 'device.denied' : 'device.hint')}
        </p>
      </div>
    );
  }
  const accounts = [...new Set(calendars.map(({ account }) => account))];
  return (
    <>
      {calendars.length === 0 && <p>{l10n.text('device.none')}</p>}
      {accounts.map((account) => (
        <fieldset className="setting" key={account}>
          <legend>
            <bdi>{account}</bdi>
          </legend>
          <div>
            {calendars
              .filter((calendar) => calendar.account === account)
              .map(({ id, name }) => (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={chosen.includes(id)}
                    onChange={(e) =>
                      chooseDeviceCalendars(
                        // Calendars that no longer exist are dropped here.
                        calendars
                          .map((calendar) => calendar.id)
                          .filter((other) =>
                            other === id ? e.target.checked : chosen.includes(other),
                          ),
                      )
                    }
                  />
                  <bdi>{name}</bdi>
                </label>
              ))}
          </div>
        </fieldset>
      ))}
      <p className="hint">{l10n.text('device.shown')}</p>
    </>
  );
}
