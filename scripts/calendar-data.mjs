// Usage: node scripts/calendar-data.mjs validate | manifest
//   manifest  rewrites data/manifest.json; raise DATA_VERSION when the content changes
//   validate  checks schemas, references, dates and checksums
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

const DATA_VERSION = '2026.12.26.1';
const SCHEMA_VERSION = 2;
/** Solar-hijri years to which all rules apply. In others, only those with "since" do. */
const SUPPORTED_RANGE = { calendar: 'solar-hijri', firstYear: 1405, lastYear: 1406 };
const FILES = {
  'holidays/iran/holidays.json': 'calendar-event',
  'occasions/iran/occasions.json': 'calendar-event',
  'lunar-hijri/iran-months.json': 'lunar-months',
  'new-year/iran.json': 'new-year',
  'sources/sources.json': 'sources',
};

const path = (name) => fileURLToPath(new URL(`../data/${name}`, import.meta.url));
// Line endings are normalised, so that a checkout on Windows yields the same checksum.
const text = (name) => readFileSync(path(name), 'utf8').replaceAll('\r\n', '\n');
const json = (name) => JSON.parse(text(name));
const checksum = (name) => createHash('sha256').update(text(name)).digest('hex');
const files = () => Object.keys(FILES).map((name) => ({ path: name, sha256: checksum(name) }));

function validate() {
  const errors = [];
  const ajv = new Ajv({ allErrors: true });
  for (const [name, schema] of Object.entries(FILES)) {
    const check = ajv.compile(json(`schema/${schema}.schema.json`));
    if (!check(json(name))) errors.push(`${name}: ${ajv.errorsText(check.errors)}`);
  }
  if (errors.length > 0) return errors;

  const { sources } = json('sources/sources.json');
  const holidays = json('holidays/iran/holidays.json').events;
  const occasions = json('occasions/iran/occasions.json').events;
  const events = [...holidays, ...occasions];
  const { months } = json('lunar-hijri/iran-months.json');
  const authority = new Map(sources.map((source) => [source.id, source.authority]));

  const duplicates = (label, ids) => {
    const repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (repeated.length > 0) errors.push(`${label}: duplicate ${repeated.join(', ')}`);
  };
  duplicates(
    'sources',
    sources.map((source) => source.id),
  );
  duplicates(
    'events',
    events.map((event) => event.id),
  );
  duplicates(
    'lunar months',
    months.map((month) => `${month.year}/${month.month}`),
  );

  // Holidays are kept apart, because an error there has more consequences.
  for (const { id } of holidays.filter((event) => !event.isHoliday)) {
    errors.push(`${id}: not a holiday, belongs in occasions.json`);
  }
  for (const { id } of occasions.filter((event) => event.isHoliday)) {
    errors.push(`${id}: a holiday, belongs in holidays.json`);
  }
  duplicates(
    'titles on one day',
    events.map(({ rule, title }) => `${JSON.stringify(rule)} ${title.fa}`),
  );

  const longestMonth = {
    'solar-hijri': (month) => (month <= 6 ? 31 : 30),
    gregorian: (month) => (month === 2 ? 29 : [4, 6, 9, 11].includes(month) ? 30 : 31),
    'lunar-hijri': () => 30,
  };
  for (const { id, rule, since, isOfficial, sourceIds } of events) {
    if (since !== undefined && (rule.calendar !== 'solar-hijri' || rule.day === undefined)) {
      errors.push(`${id}: since requires a fixed day of the solar-hijri calendar`);
    }
    for (const source of sourceIds) {
      if (!authority.has(source)) errors.push(`${id}: unknown source ${source}`);
    }
    if (isOfficial && !sourceIds.some((source) => authority.get(source) === 'primary')) {
      errors.push(`${id}: isOfficial requires a primary source`);
    }
    if (Number.isInteger(rule.day) && rule.day > longestMonth[rule.calendar](rule.month)) {
      errors.push(`${id}: day ${rule.day} never exists in month ${rule.month}`);
    }
  }
  for (const { year, month, start, status, sourceId } of months) {
    const label = `lunar month ${year}/${month}`;
    if (!authority.has(sourceId)) errors.push(`${label}: unknown source ${sourceId}`);
    if (status === 'official' && authority.get(sourceId) !== 'primary') {
      errors.push(`${label}: status "official" requires a primary source`);
    }
    const date = new Date(Date.UTC(start.year, start.month - 1, start.day));
    if (date.getUTCMonth() !== start.month - 1) errors.push(`${label}: invalid start date`);
  }

  const { newYears } = json('new-year/iran.json');
  duplicates(
    'new years',
    newYears.map(({ year }) => year),
  );
  for (const { year, moment, sourceId } of newYears) {
    if (authority.get(sourceId) !== 'primary') errors.push(`new year ${year}: no primary source`);
    if (new Date(moment).getUTCFullYear() !== year + 621)
      errors.push(`new year ${year}: ${moment}`);
  }

  const manifest = json('manifest.json');
  if (manifest.dataVersion !== DATA_VERSION || manifest.schemaVersion !== SCHEMA_VERSION) {
    errors.push('manifest.json: version differs from scripts/calendar-data.mjs');
  }
  if (JSON.stringify(manifest.files) !== JSON.stringify(files())) {
    errors.push('manifest.json: checksums are out of date; run "pnpm data:manifest"');
  }
  return errors;
}

const command = process.argv[2];
if (command === 'manifest') {
  const manifest = {
    dataVersion: DATA_VERSION,
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    supportedRange: SUPPORTED_RANGE,
    files: files(),
  };
  writeFileSync(path('manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Wrote data/manifest.json (${DATA_VERSION})`);
} else if (command === 'validate') {
  const errors = validate();
  for (const error of errors) console.error(error);
  if (errors.length > 0) process.exit(1);
  console.log('Calendar data is valid');
} else {
  console.error('Usage: calendar-data.mjs validate | manifest');
  process.exit(2);
}
