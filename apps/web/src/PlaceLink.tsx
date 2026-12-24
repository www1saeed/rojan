import { platform } from '@platform';
import { ExternalLink, MapPin } from 'lucide-react';
import { useApp } from './context';

/** Opens the place of an event in a map, or the address of an online meeting. */
export function PlaceLink({ location }: { location: string }) {
  const { l10n } = useApp();
  const place = location.trim();
  if (!place) return null;
  const online = /^https?:\/\/\S+$/i.test(place);
  const label = l10n.text(online ? 'event.location.link' : 'event.location.map');
  const Icon = online ? ExternalLink : MapPin;
  return (
    <a
      className="button-like icon-button"
      href={
        online
          ? place
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
      }
      target="_blank"
      rel="noreferrer"
      aria-label={`${label}: ${place}`}
      data-tip={label}
      onClick={(e) => {
        if (online || !platform.openMap) return;
        e.preventDefault();
        void platform.openMap(place);
      }}
    >
      <Icon size={20} aria-hidden="true" />
    </a>
  );
}
