import type { MessageKey } from '@rojan/localization';
import type { City } from '@rojan/prayer-times/cities';
import { Search } from 'lucide-react';
import { useRef, useState } from 'react';
import { useApp } from './context';

const MOST_RESULTS = 8;
// Large; most people never need it.
const loadCities = () => import('@rojan/prayer-times/cities');

/** Finds a city of the world by its name in many languages. Works without a connection. */
export function CitySearch({ onFound }: { onFound: (city: City) => void }) {
  const { l10n } = useApp();
  const [text, setText] = useState('');
  const [found, setFound] = useState<readonly City[]>([]);
  const [message, setMessage] = useState<MessageKey>();
  const latest = useRef('');
  const countries = new Intl.DisplayNames(l10n.locale, { type: 'region' });

  const search = async (next: string) => {
    setText(next);
    setMessage(undefined);
    latest.current = next;
    try {
      const { searchCities } = await loadCities();
      if (latest.current !== next) return;
      const cities = searchCities(next, MOST_RESULTS);
      setFound(cities);
      if (next.trim() && cities.length === 0) setMessage('prayer.search.none');
    } catch {
      setMessage('prayer.search.failed');
    }
  };

  return (
    <>
      <label className="search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          placeholder={l10n.text('prayer.search')}
          aria-label={l10n.text('prayer.search')}
          value={text}
          autoComplete="off"
          onChange={(e) => void search(e.target.value)}
        />
      </label>
      {found.length > 0 && (
        <ul className="cities">
          {found.map((city) => (
            <li key={`${city.latitude}/${city.longitude}`}>
              <button
                type="button"
                onClick={() => {
                  // A search that is still running must not open the list again.
                  latest.current = '';
                  setText('');
                  setFound([]);
                  onFound(city);
                }}
              >
                <bdi>{city.names[l10n.locale]}</bdi>
                <span className="hint">
                  {[city.region?.[l10n.locale], countries.of(city.country)]
                    .filter(Boolean)
                    .join(l10n.text('list.separator'))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status">{message && l10n.text(message)}</p>
    </>
  );
}
