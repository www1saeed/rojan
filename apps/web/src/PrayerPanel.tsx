import { platform } from '@platform';
import { MapPin, MoonStar, X } from 'lucide-react';
import {
  NIGHT_RULE_NAMES,
  nightRuleMatters,
  PRAYER_METHODS,
  type Place,
} from '@rojan/prayer-times';
import type { MessageKey } from '@rojan/localization';
import { useEffect, useRef, useState } from 'react';
import { Choice } from './Choice';
import { CitySearch } from './CitySearch';
import { useApp } from './context';
import { PrayerAlertChoices } from './PrayerAlertChoices';
import { placeName } from './place-name';
import { PanelTitle } from './PanelTitle';
import { viewerZone, type Settings } from './settings';

export function PrayerPanel({ onChange }: { onChange: (change: Partial<Settings>) => void }) {
  const { l10n, settings } = useApp();
  const { prayerPlace: place, prayerMethod, nightRule } = settings;
  const panel = useRef<HTMLElement>(null);
  const setPlace = (prayerPlace: Place | null) => {
    onChange({ prayerPlace });
    // The pressed button disappears.
    panel.current?.focus({ preventScroll: true });
  };
  return (
    <section className="panel" ref={panel} tabIndex={-1} aria-label={l10n.text('prayer.title')}>
      <PanelTitle icon={MoonStar}>{l10n.text('prayer.title')}</PanelTitle>
      {place ? (
        <>
          <p className="place">
            <MapPin size={18} aria-hidden="true" />
            <bdi>{placeName(place, l10n)}</bdi>
            <button type="button" onClick={() => setPlace(null)}>
              <X size={18} aria-hidden="true" />
              {l10n.text('prayer.remove')}
            </button>
          </p>
          <Choice
            label={l10n.text('prayer.method')}
            value={prayerMethod}
            options={PRAYER_METHODS}
            name={(method) => l10n.text(`prayer.method.${method}`)}
            onChange={(prayerMethod) => onChange({ prayerMethod })}
          />
          {nightRuleMatters(place) && (
            <>
              <Choice
                label={l10n.text('prayer.rule')}
                value={nightRule}
                options={NIGHT_RULE_NAMES}
                name={(rule) => l10n.text(`prayer.rule.${rule}`)}
                onChange={(nightRule) => onChange({ nightRule })}
              />
              <p className="hint">{l10n.text('prayer.rule.hint')}</p>
            </>
          )}
          {platform.prayerAlerts && <PrayerAlertChoices onChange={onChange} />}
        </>
      ) : (
        <PlaceSearch onFound={setPlace} />
      )}
      <p className="hint">
        {l10n.text('prayer.sources')}{' '}
        <a href="https://www.geonames.org" target="_blank" rel="noreferrer">
          GeoNames
        </a>{' '}
        (CC BY)
      </p>
    </section>
  );
}

function PlaceSearch({ onFound }: { onFound: (place: Place) => void }) {
  const { l10n, settings } = useApp();
  const [message, setMessage] = useState<MessageKey>();
  const open = useRef(false);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const locate = async () => {
    setMessage('prayer.locating');
    try {
      const { latitude, longitude } = await platform.locate();
      // The user has left, or has chosen a city meanwhile.
      if (!open.current) return;
      // About one kilometre: enough for the minute, and settings can be part of a backup file.
      const round = (value: number) => Math.round(value * 100) / 100;
      onFound({
        latitude: round(latitude),
        longitude: round(longitude),
        zone: viewerZone({ ...settings, timeZone: 'system' }),
      });
    } catch {
      setMessage('prayer.location.failed');
    }
  };

  return (
    <>
      <p className="hint">{l10n.text('prayer.hint')}</p>
      <CitySearch
        onFound={({ names, latitude, longitude, zone }) =>
          onFound({ names, latitude, longitude, zone })
        }
      />
      <div>
        <button type="button" onClick={() => void locate()}>
          <MapPin size={18} aria-hidden="true" />
          {l10n.text('prayer.locate')}
        </button>
        <p className="hint">{l10n.text('prayer.locate.hint')}</p>
      </div>
      <p role="status">{message && l10n.text(message)}</p>
    </>
  );
}
