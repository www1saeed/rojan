// Usage: node scripts/cities.mjs <folder>
// Writes data/cities/cities.json from these files of https://download.geonames.org/export/dump/,
// unpacked: cities15000.txt, cities1000.txt, admin1CodesASCII.txt, alternateNamesV2.txt
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const folder = process.argv[2];
const LANGUAGES = ['en', 'fa', 'de'];
/** Everywhere else, the location of the device helps those who live in a small town. */
const MINIMUM = { IR: 1000, DE: 20_000, AT: 20_000, CH: 20_000 };
const MINIMUM_ELSEWHERE = 100_000;
// Quarters, farms, abandoned and historical places.
const SKIPPED = new Set(['PPLX', 'PPLF', 'PPLQ', 'PPLH', 'PPLW']);

const lines = (name) => readFileSync(join(folder, name), 'utf8').split('\n').filter(Boolean);

const places = new Map();
for (const line of [...lines('cities15000.txt'), ...lines('cities1000.txt')]) {
  const f = line.split('\t');
  const [id, name, latitude, longitude] = [f[0], f[1], Number(f[4]), Number(f[5])];
  const [kind, country, region, population, zone] = [f[7], f[8], f[10], Number(f[14]), f[17]];
  const wanted = population >= (MINIMUM[country] ?? MINIMUM_ELSEWHERE) || kind === 'PPLC';
  // The population of many small towns in Iran is unknown.
  const seat = country === 'IR' && kind.startsWith('PPLA');
  if (SKIPPED.has(kind) || !(wanted || seat) || !zone) continue;
  // Without a language, but with the usual ways to write Persian names in Latin letters.
  const latin =
    country === 'IR' ? f[3].split(',').filter((name) => /^[a-z][a-z' -]{2,}$/i.test(name)) : [];
  places.set(id, { id, name, latitude, longitude, country, region, population, zone, latin });
}
const plain = (text) => text.normalize('NFD').replace(/\p{M}|[ʻʼ‘’]/gu, '');
const cleanPersian = (name) =>
  name
    .replaceAll('ي', 'ی')
    .replaceAll('ك', 'ک')
    // Vowel signs and invisible marks, but not the zero-width non-joiner.
    .replace(/[\u064b-\u0652\u0670\u200b\u200d-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
    .replace(/^(استان|شهرستان) (?=\S)/, '')
    .trim();

const regions = new Map();
for (const line of lines('admin1CodesASCII.txt')) {
  const [code, name, , id] = line.split('\t');
  if (code.startsWith('IR.')) regions.set(code.slice(3), { id, name });
}

/** The consonants, roughly, to find the Persian name that belongs to a Latin one. */
const PERSIAN = {
  ...{ ب: 'b', پ: 'p', ت: 't', ط: 't', ث: 's', س: 's', ص: 's', ج: 'j', چ: 'c', ح: 'h', خ: 'x' },
  ...{ د: 'd', ذ: 'z', ز: 'z', ض: 'z', ظ: 'z', ر: 'r', ژ: 'j', ش: 'w', غ: 'q', ق: 'q', ف: 'f' },
  ...{ ک: 'k', گ: 'g', ل: 'l', م: 'm', ن: 'n', ه: 'h' },
};
const LATIN = { sh: 'w', ch: 'c', kh: 'x', gh: 'q', zh: 'j', ph: 'f' };
const consonants = (text) =>
  [
    ...plain(text)
      .toLowerCase()
      .replace(/sh|ch|kh|gh|zh|ph/g, (pair) => LATIN[pair]),
  ]
    .map((letter) => PERSIAN[letter] ?? (/[bptsjchxdzrwqfkglmn]/.test(letter) ? letter : ''))
    .join('');
const distance = (a, b) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (const [i, x] of [...a].entries()) {
    const next = [i + 1];
    for (const [j, y] of [...b].entries()) {
      next.push(Math.min(row[j + 1] + 1, next[j] + 1, row[j] + (x === y ? 0 : 1)));
    }
    row = next;
  }
  return row.at(-1);
};

const wantedIds = new Set([...places.keys(), ...[...regions.values()].map(({ id }) => id)]);
const names = new Map();
/** Other spellings, only for the search. */
const spellings = new Map();
for await (const line of createInterface({
  input: createReadStream(join(folder, 'alternateNamesV2.txt')),
})) {
  const [, id, language, name, preferred, short, colloquial, historic] = line.split('\t');
  if (!LANGUAGES.includes(language) || !wantedIds.has(id) || colloquial || historic) continue;
  if (language === 'fa' && !/[آ-ی]/.test(name)) continue;
  if (language !== 'fa') spellings.set(id, [...(spellings.get(id) ?? []), name]);
  let rank = (preferred ? 2 : 0) + (short ? 0 : 1);
  // In Iran, former names and those of districts are not marked as such.
  const place = places.get(id);
  if (language === 'fa' && place?.country === 'IR') {
    rank = -distance(consonants(cleanPersian(name)), consonants(place.name));
  }
  const known = names.get(`${id}/${language}`);
  if (!known || rank > known.rank) names.set(`${id}/${language}`, { name, rank });
}
/** Misspelt or missing in GeoNames. */
const CORRECTED = { Gorgan: 'گرگان', Nasimshahr: 'نسیم‌شهر', 'Shahr-e Kord': 'شهرکرد' };
const nameIn = (id, language) => {
  const name = names.get(`${id}/${language}`)?.name;
  if (language === 'fa' && CORRECTED[plain(places.get(id)?.name ?? '')]) {
    return CORRECTED[plain(places.get(id).name)];
  }
  return name && language === 'fa' ? cleanPersian(name) : name;
};
/** Old English names of places that everybody in Iran calls differently. */
const USUAL = { Bushire: 'Bushehr', Susa: 'Shush' };
/** Some English names of places in Iran are translations, which nobody uses. */
const englishName = ({ id, name, country }) => {
  if (country !== 'IR') return nameIn(id, 'en') ?? name;
  const known = names.get(`${id}/en`);
  const usual = known && (known.rank > 1 || plain(known.name)[0] === plain(name)[0]);
  const chosen = plain(usual ? known.name : name);
  return USUAL[chosen] ?? chosen;
};

const zones = [...new Set([...places.values()].map(({ zone }) => zone))].sort();
const regionCodes = [...regions.keys()].sort();
const triple = (id, en) => {
  const fa = nameIn(id, 'fa') ?? '';
  const de = nameIn(id, 'de') ?? '';
  // Empty: as in English.
  return [en, fa === en ? '' : fa, de === en ? '' : de];
};
const round = (value) => Math.round(value * 1000) / 1000;
const sorted = [...places.values()].sort(
  (a, b) => b.population - a.population || Number(a.id) - Number(b.id),
);
const near = (a, b) =>
  Math.abs(a.latitude - b.latitude) < 0.1 && Math.abs(a.longitude - b.longitude) < 0.1;
const key = (p) => nameIn(p.id, 'fa') ?? plain(p.name);
const kept = [];
const byName = new Map();
for (const place of sorted) {
  // Some places are listed twice.
  const others = byName.get(key(place)) ?? [];
  if (others.some((other) => near(other, place))) continue;
  byName.set(key(place), [...others, place]);
  kept.push(place);
}
const same = (text) =>
  plain(text)
    .toLowerCase()
    .replace(/[\s'._-]/g, '');
const others = (p, shown) => {
  const known = new Set(shown.map(same));
  return [p.name, ...(spellings.get(p.id) ?? []), ...p.latin].filter((name) => {
    const isNew = !known.has(same(name));
    known.add(same(name));
    return isNew;
  });
};
/** How far a city extends from its centre, in kilometres, if 5,000 people live on each square one. */
const reach = (population) => Math.round(Math.sqrt(population / 5000 / Math.PI) * 10) / 10;
const rows = kept.map((p) => {
  const shown = triple(p.id, englishName(p));
  const more = others(p, shown);
  return [
    ...shown,
    p.country,
    p.country === 'IR' ? regionCodes.indexOf(p.region) : -1,
    round(p.latitude),
    round(p.longitude),
    zones.indexOf(p.zone),
    reach(p.population),
    ...(more.length > 0 ? [more] : []),
  ];
});

const out = fileURLToPath(new URL('../data/cities/cities.json', import.meta.url));
const list = (values) => values.map((value) => JSON.stringify(value)).join(',\n');
writeFileSync(
  out,
  `{\n"source": "GeoNames, https://www.geonames.org, CC BY 4.0",\n"zones": ${JSON.stringify(zones)},\n` +
    `"regions": [\n${list(regionCodes.map((code) => triple(regions.get(code).id, nameIn(regions.get(code).id, 'en') ?? regions.get(code).name)))}\n],\n` +
    `"cities": [\n${list(rows)}\n]\n}\n`,
);
const missing = rows.filter((row) => !row[1]);
console.log(rows.length, 'cities, without a Persian name:', missing.length);
console.log(
  'Iran:',
  rows.filter((r) => r[3] === 'IR').length,
  'without:',
  missing.filter((r) => r[3] === 'IR').length,
);
