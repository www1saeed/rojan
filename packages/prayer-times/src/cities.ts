import data from '../../../data/cities/cities.json';
import type { Place } from './index';

export interface City extends Place {
  readonly names: NonNullable<Place['names']>;
  /** ISO 3166 code. */
  readonly country: string;
  /** Province; only for Iran, where many places have the same name. */
  readonly region?: NonNullable<Place['names']>;
}

type Names = [en: string, fa: string, de: string];
type Row = [
  ...Names,
  country: string,
  region: number,
  lat: number,
  lon: number,
  zone: number,
  spellings?: string[],
];

const names = ([en, fa, de]: Names) => ({ en, fa: fa || en, de: de || en });
const regions = (data.regions as Names[]).map(names);
const zones: readonly string[] = data.zones;

/** The same for different spellings: Arabic letters, spaces, accents and vowel signs. */
const normalize = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[\p{M}\p{Cf}\s'’ʻʼ_.-]/gu, '')
    .toLowerCase()
    .replaceAll('ß', 'ss')
    .replaceAll('ي', 'ی')
    .replaceAll('ى', 'ی')
    .replaceAll('ك', 'ک')
    .replaceAll('ة', 'ه')
    .replaceAll('ؤ', 'و');

// Sorted by population.
const cities = (data.cities as unknown as Row[]).map(
  ([en, fa, de, country, region, latitude, longitude, zone, spellings = []]) => {
    const city: City = {
      names: names([en, fa, de]),
      country,
      ...(regions[region] && { region: regions[region] }),
      latitude,
      longitude,
      zone: zones[zone] ?? 'UTC',
    };
    return { city, keys: [...new Set([en, fa, de, ...spellings].filter(Boolean).map(normalize))] };
  },
);

/** Names that begin with the text come first, then the larger city. */
export function searchCities(text: string, most: number): readonly City[] {
  const query = normalize(text);
  if (!query) return [];
  const exact: City[] = [];
  const beginning: City[] = [];
  const containing: City[] = [];
  for (const { city, keys } of cities) {
    if (keys.includes(query)) exact.push(city);
    else if (keys.some((key) => key.startsWith(query))) beginning.push(city);
    else if (query.length > 2 && keys.some((key) => key.includes(query))) containing.push(city);
  }
  return [...exact, ...beginning, ...containing].slice(0, most);
}
