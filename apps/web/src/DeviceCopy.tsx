import type { PersonalEvent } from '@rojan/event-engine';
import { EXPANDED_YEARS } from '@rojan/ical';
import { platform } from '@platform';
import { CalendarPlus, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from './context';
import { deviceCopyOf } from './device-copies';
import type { DeviceCalendar, DeviceCalendars, DeviceCopy as Copy } from './platform/types';

/** Puts a copy of the stored event into a calendar of the phone, only when the user asks for it. */
export function DeviceCopy({ event }: { event: PersonalEvent }) {
  const device = platform.deviceCalendars;
  return device ? <CopyOf device={device} event={event} /> : null;
}

function CopyOf({ device, event }: { device: DeviceCalendars; event: PersonalEvent }) {
  const { l10n, today } = useApp();
  const [copy, setCopy] = useState<Copy>();
  const [calendars, setCalendars] = useState<readonly DeviceCalendar[]>();
  const [target, setTarget] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const group = useRef<HTMLFieldSetElement>(null);

  const findCopy = useCallback(
    async () => (await device.copies()).find(({ link }) => link === event.id),
    [device, event.id],
  );
  useEffect(() => {
    findCopy()
      .then(setCopy)
      // Without the permission, there is no copy to be shown.
      .catch(() => undefined);
  }, [findCopy]);

  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    try {
      setStatus(await work());
      setCopy(await findCopy());
    } catch {
      setStatus(l10n.text('device.copy.failed'));
    }
    setBusy(false);
    // The pressed button has disappeared.
    group.current?.focus({ preventScroll: true });
  };
  const write = (calendar: string) =>
    run(async () => {
      const next = deviceCopyOf(event, today, l10n);
      if (next.rows.length === 0 && !copy) return l10n.text('exchange.nothing');
      await device.write(calendar, event.id, next);
      setCalendars(undefined);
      return l10n.text(next.rows.length > 1 ? 'device.copy.expanded' : 'device.copy.done', {
        years: EXPANDED_YEARS,
      });
    });
  const choose = async () => {
    try {
      const writable = (await device.list(true)).filter((calendar) => calendar.writable);
      // Without the permission, an existing copy was not known.
      const known = await findCopy();
      if (known) {
        setCopy(known);
        group.current?.focus({ preventScroll: true });
        return;
      }
      setCalendars(writable);
      setTarget(writable[0]?.id ?? '');
      setStatus(writable.length === 0 ? l10n.text('device.copy.none') : '');
    } catch {
      setStatus(l10n.text('device.denied'));
    }
  };

  return (
    <fieldset className="device-copy" ref={group} tabIndex={-1}>
      <legend>{l10n.text('device.copy.title')}</legend>
      {copy ? (
        <>
          <p>
            {l10n.text('device.copy.in')} <bdi>{copy.calendar}</bdi>
          </p>
          <button type="button" disabled={busy} onClick={() => void write(copy.calendarId)}>
            <RefreshCw size={18} aria-hidden="true" />
            {l10n.text('device.copy.update')}
          </button>
          <button
            type="button"
            className="danger"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await device.remove([event.id]);
                return l10n.text('device.copy.removed');
              })
            }
          >
            <Trash2 size={18} aria-hidden="true" />
            {l10n.text('device.copy.remove')}
          </button>
        </>
      ) : calendars && calendars.length > 0 ? (
        <>
          <select
            autoFocus
            aria-label={l10n.text('device.copy.calendar')}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          >
            {calendars.map(({ id, name, account }) => (
              <option key={id} value={id}>
                {name === account ? name : `${name} (${account})`}
              </option>
            ))}
          </select>
          <button type="button" disabled={busy} onClick={() => void write(target)}>
            <CalendarPlus size={18} aria-hidden="true" />
            {l10n.text('device.copy.write')}
          </button>
        </>
      ) : (
        <button type="button" onClick={() => void choose()}>
          <CalendarPlus size={18} aria-hidden="true" />
          {l10n.text('device.copy.choose')}
        </button>
      )}
      <p className="hint" role="status">
        {status || l10n.text('device.copy.hint')}
      </p>
    </fieldset>
  );
}
