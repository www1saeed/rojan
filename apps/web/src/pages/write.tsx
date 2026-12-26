/// <reference types="node" />
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createLocalizer, direction, LOCALES, type Locale } from '@rojan/localization';
import { civilDateAt } from '@rojan/calendar-core';
import { dayToIso } from '@rojan/event-engine';
import { renderToStaticMarkup } from 'react-dom/server';
import brand from '../../../../config/brand.json';
import { writePage } from '../browser-state';
import { engine, eventCalendar } from '../calendar';
import { AppContext, type AppState } from '../context';
import { Explore } from '../Explore';
import { Footer } from '../Footer';
import { Header } from '../Header';
import HistoryView from '../history/HistoryView';
import release from '../../../../config/android-release.json';
import InstallView from '../install/InstallView';
import { TEXTS as INSTALL } from '../install/texts';
import { questions } from '../nowruz/faq';
import { nowruzAt } from '../nowruz/model';
import NowruzView from '../nowruz/NowruzView';
import { ramadanAt } from '../ramadan/model';
import RamadanView from '../ramadan/RamadanView';
import { PeriodNavigation } from '../PeriodNavigation';
import ScienceView from '../science/ScienceView';
import { defaultSettings, digitsFor, occasionGroup } from '../settings';
import { holidayAddress, holidayFile, holidayPath } from '../subscribe/holiday-file';
import AgeView from '../dates/AgeView';
import SubscribeView from '../subscribe/SubscribeView';
import CalendarPage from '../year/CalendarPage';
import { byDay } from '../year/Holidays';
import { solarYear } from '../year/model';
import { AboutView } from '../views/AboutView';
import { ConverterView } from '../views/ConverterView';
import { EMPTY_SEARCH } from '../views/occasion-search';
import { OccasionsView } from '../views/OccasionsView';
import { manifestOf, PAGES, placeOf, to, type Target } from './addresses';
import { toMarkdown } from './markdown';
import { metaOf, siteName } from './meta';

/**
 * Writes the pages of the website after it has been built, so that search engines, programs that
 * read and people without JavaScript get their text. In a browser, the app then takes over.
 */

const DIST = 'dist';
const TARGETS: readonly Target[] = ['month', ...PAGES];
const full = (target: Target, locale: Locale) => new URL(to(target, locale), brand.url).href;
const IMAGE = new URL(`${import.meta.env.BASE_URL}share.png`, brand.url).href;

const nothing = () => undefined;
const today = engine.toDayNumber(civilDateAt(new Date(), 'Asia/Tehran'));

function state(locale: Locale): AppState {
  const settings = { ...defaultSettings(locale), timeZone: 'Asia/Tehran' as const };
  return {
    l10n: createLocalizer(locale, settings.digits),
    l10nFor: (calendar) => createLocalizer(locale, digitsFor(settings, calendar)),
    settings,
    changeSettings: nothing,
    today,
    selected: today,
    select: nothing,
    occasions: (first, last = first) =>
      eventCalendar
        .between(first, last)
        .filter(({ event }) => settings.occasions.includes(occasionGroup(event))),
    personal: { status: 'ready', data: { events: [], categories: [] }, unreadable: 0 },
    personalEvents: () => [],
    needEvents: nothing,
    category: nothing,
    incoming: undefined,
    incomingShown: nothing,
    change: () => Promise.resolve(false),
    createEvent: nothing,
    openEvent: nothing,
    openTask: nothing,
  };
}

/** The start page says what this is; the calendar itself depends on the day and the visitor. */
function Welcome({ locale }: { locale: Locale }) {
  const { title, description } = metaOf('month', locale);
  return (
    <>
      <section className="welcome">
        <h1>{title}</h1>
        <p>{description}</p>
      </section>
      <Explore />
    </>
  );
}

function Content({ target, locale }: { target: Target; locale: Locale }) {
  const view = target.split('/')[0];
  if (view === 'science') return <ScienceView />;
  if (view === 'history') return <HistoryView />;
  if (view === 'nowruz') return <NowruzView />;
  if (view === 'ramadan') return <RamadanView />;
  if (view === 'install') return <InstallView />;
  if (view === 'calendar') return <CalendarPage />;
  if (view === 'subscribe') return <SubscribeView />;
  if (view === 'age') return <AgeView />;
  if (view === 'converter') return <ConverterView />;
  if (view === 'about') return <AboutView />;
  if (view === 'occasions') {
    return (
      <>
        <PeriodNavigation view="occasions" />
        <OccasionsView search={EMPTY_SEARCH} onSearch={nothing} />
      </>
    );
  }
  return <Welcome locale={locale} />;
}

function render(target: Target, locale: Locale): { page: string; main: string } {
  const { view, subpage } = placeOf(to(target, locale), '');
  writePage({ view, subpage, locale });
  const value = state(locale);
  const show = (children: React.ReactNode) =>
    renderToStaticMarkup(<AppContext value={value}>{children}</AppContext>);
  const main = show(<Content target={target} locale={locale} />);
  return {
    main,
    // React also asks for the logo in advance, which only makes sense in the head.
    page: `${show(<Header view={view} />).replace(/^<link [^>]*>/, '')}<main>${main}</main>${show(<Footer onLocale={nothing} />)}`,
  };
}

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const element = (tag: string, attributes: Record<string, string>) =>
  `<${tag} ${Object.entries(attributes)
    .map(([key, value]) => `${key}="${escape(value)}"`)
    .join(' ')} />`;

/** The moment as an event, and the questions with their answers. */
/** The dates are expected until the new moon has been seen, and the page says so. */
function ramadanDescription(name: string): object {
  const { first, length } = ramadanAt(today);
  return {
    about: {
      '@type': 'Event',
      name,
      startDate: dayToIso(engine, first),
      endDate: dayToIso(engine, first + length - 1),
    },
  };
}

function nowruzDescription(name: string, locale: Locale): object {
  const { begun: _, ...nowruz } = nowruzAt(Date.now());
  return {
    '@type': ['WebPage', 'FAQPage'],
    about: {
      '@type': 'Event',
      name,
      startDate: new Date(nowruz.time).toISOString(),
      endDate: dayToIso(engine, nowruz.day + 12),
      eventStatus: 'https://schema.org/EventScheduled',
      location: { '@type': 'Country', name: 'Iran' },
      sameAs: 'https://www.wikidata.org/wiki/Q483236',
    },
    mainEntity: questions(state(locale), nowruz).map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

/** The holidays of a year as a list of days. */
function calendarDescription(year: number, locale: Locale): object {
  return {
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: byDay(solarYear(year).holidays).map(([day, found], i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Event',
          name: found.map(({ event }) => event.title[locale]).join('; '),
          startDate: dayToIso(engine, day),
          endDate: dayToIso(engine, day),
          eventStatus: 'https://schema.org/EventScheduled',
          location: { '@type': 'Country', name: 'Iran' },
        },
      })),
    },
  };
}

/** The steps for the iPhone, which has no store entry to be found, and the file for Android. */
function installDescription(locale: Locale): object {
  const texts = INSTALL[locale];
  const plain = (key: keyof typeof texts) => texts[key].replaceAll('**', '');
  return {
    mainEntity: {
      '@type': 'HowTo',
      name: `${texts.title}: ${texts.ios}`,
      step: (['ios.1', 'ios.2', 'ios.3', 'ios.4'] as const).map((key, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: plain(key),
        text: plain(`${key}.more`),
      })),
    },
    about: {
      '@type': 'SoftwareApplication',
      name: siteName(locale),
      operatingSystem: 'Android',
      applicationCategory: 'UtilitiesApplication',
      softwareVersion: release.version,
      downloadUrl: release.url,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    },
  };
}

/** Tells search engines what a page is, in the vocabulary of schema.org. */
function description(target: Target, locale: Locale): object {
  const url = full(target, locale);
  const { title, description } = metaOf(target, locale);
  const { author } = brand;
  const person = {
    '@type': 'Person',
    name: locale === 'fa' ? author.nativeName : author.name,
    url: author.url,
  };
  const site = {
    '@type': 'WebSite',
    '@id': `${brand.url}/#website`,
    name: siteName(locale),
    url: full('month', locale),
  };
  if (target === 'month') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          ...site,
          alternateName: [brand.name, brand.nativeName],
          inLanguage: LOCALES,
          publisher: person,
        },
        {
          '@type': 'WebApplication',
          name: siteName(locale),
          url,
          description,
          inLanguage: LOCALES,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Web, iOS, Android, Windows, macOS, Linux',
          installUrl: full('install', locale),
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          image: IMAGE,
          author: person,
          sameAs: [brand.repository],
        },
      ],
    };
  }
  const parts = target.split('/');
  // A year is not a chapter: there is no page above it.
  const year = parts[0] === 'calendar' ? Number(parts[1]) : undefined;
  const chapter = !year && parts.length > 1;
  const path = [
    'month' as Target,
    ...(year ? [target] : parts.map((_, i) => parts.slice(0, i + 1).join('/') as Target)),
  ];
  const name = (item: Target) =>
    item === 'month' ? siteName(locale) : metaOf(item, locale).title.split(/ [|·] /)[0]!;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': chapter ? 'Article' : target === 'about' ? 'AboutPage' : 'WebPage',
        '@id': url,
        url,
        name: title,
        ...(chapter ? { headline: name(target), mainEntityOfPage: url } : {}),
        description,
        inLanguage: locale,
        image: IMAGE,
        author: person,
        publisher: person,
        isAccessibleForFree: true,
        isPartOf: site,
        ...(target === 'ramadan' ? ramadanDescription(title.split(' | ')[0]!) : {}),
        ...(target === 'nowruz' ? nowruzDescription(title.split(':')[0]!, locale) : {}),
        ...(year ? calendarDescription(year, locale) : {}),
        ...(target === 'install' ? installDescription(locale) : {}),
        ...(target === 'subscribe'
          ? {
              mainEntity: {
                '@type': 'DataDownload',
                name: name(target),
                contentUrl: holidayAddress(locale),
                encodingFormat: 'text/calendar',
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: path.map((item, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: name(item),
          item: full(item, locale),
        })),
      },
    ],
  };
}

const alternates = (target: Target) => [
  ...LOCALES.map((locale) => [locale, full(target, locale)] as const),
  ['x-default', full(target, target === 'month' ? 'fa' : 'en')] as const,
];
const OG_LOCALES = { fa: 'fa_IR', de: 'de_DE', en: 'en_US' };

function head(target: Target, locale: Locale, styles: readonly string[]): string {
  const { title, description: text } = metaOf(target, locale);
  const url = full(target, locale);
  return [
    `<title>${escape(title)}</title>`,
    element('meta', { name: 'description', content: text }),
    element('link', { rel: 'canonical', href: url }),
    ...alternates(target).map(([hreflang, href]) =>
      element('link', { rel: 'alternate', hreflang, href }),
    ),
    element('link', { rel: 'alternate', type: 'text/markdown', href: `${url}index.md` }),
    ...Object.entries({
      'og:type': /^(science|history)\//.test(target) ? 'article' : 'website',
      'og:site_name': siteName(locale),
      'og:title': title,
      'og:description': text,
      'og:url': url,
      'og:image': IMAGE,
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': metaOf('month', locale).title,
      'og:locale': OG_LOCALES[locale],
    }).map(([property, content]) => element('meta', { property, content })),
    ...LOCALES.filter((other) => other !== locale).map((other) =>
      element('meta', { property: 'og:locale:alternate', content: OG_LOCALES[other] }),
    ),
    element('meta', { name: 'twitter:card', content: 'summary_large_image' }),
    ...styles.map((href) => element('link', { rel: 'stylesheet', crossorigin: '', href })),
    // This is data and not a program, so the security policy has nothing against it.
    `<script type="application/ld+json">${JSON.stringify(description(target, locale)).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n    ');
}

interface Chunk {
  readonly css?: readonly string[];
  readonly imports?: readonly string[];
}
function stylesOf(manifest: Record<string, Chunk>, entry: string): string[] {
  const seen = new Set<string>();
  const css = new Set<string>();
  const visit = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    manifest[key]?.imports?.forEach(visit);
    manifest[key]?.css?.forEach((file) => css.add(`${import.meta.env.BASE_URL}${file}`));
  };
  visit(entry);
  return [...css];
}

function replaceOnce(text: string, search: string | RegExp, value: string): string {
  if (typeof search === 'string' ? !text.includes(search) : !search.test(text)) {
    throw new Error(`index.html has no ${String(search)}`);
  }
  return text.replace(search, () => value);
}

async function write(address: string, file: string, text: string): Promise<void> {
  const path = decodeURI(new URL(address, brand.url).pathname).slice(
    import.meta.env.BASE_URL.length,
  );
  await mkdir(join(DIST, path), { recursive: true });
  await writeFile(join(DIST, path, file), text);
}

const shell = await readFile(join(DIST, 'index.html'), 'utf8');
const manifest = JSON.parse(await readFile(join(DIST, '.vite/manifest.json'), 'utf8')) as Record<
  string,
  Chunk
>;
const VIEW_FILES: Record<string, string> = {
  science: 'src/science/ScienceView.tsx',
  history: 'src/history/HistoryView.tsx',
  nowruz: 'src/nowruz/NowruzView.tsx',
  ramadan: 'src/ramadan/RamadanView.tsx',
  install: 'src/install/InstallView.tsx',
  calendar: 'src/year/CalendarPage.tsx',
  subscribe: 'src/subscribe/SubscribeView.tsx',
  age: 'src/dates/AgeView.tsx',
  about: 'src/views/AboutView.tsx',
  converter: 'src/views/ConverterView.tsx',
  occasions: 'src/views/OccasionsView.tsx',
};
// The service worker answers with this one, whatever the address is.
await writeFile(
  join(DIST, 'app.html'),
  replaceOnce(shell, '<title>', '<meta name="robots" content="noindex" />\n    <title>'),
);

// What an app on the home screen is called, and where it begins, in the other languages.
const webManifest = JSON.parse(await readFile(join(DIST, 'manifest.webmanifest'), 'utf8')) as {
  readonly share_target: object;
};
for (const locale of LOCALES.filter((item) => item !== 'fa')) {
  const { description } = metaOf('month', locale);
  await write(
    import.meta.env.BASE_URL,
    manifestOf(locale, ''),
    JSON.stringify({
      ...webManifest,
      short_name: siteName(locale),
      description,
      lang: locale,
      dir: direction(locale),
      start_url: to('month', locale),
      share_target: { ...webManifest.share_target, action: to('month', locale) },
    }),
  );
}

// The holidays for other calendars, which ask for these addresses again and again.
for (const locale of LOCALES) {
  const [folder, file] = holidayPath(locale).split('/') as [string, string];
  await write(`${import.meta.env.BASE_URL}${folder}/`, file, holidayFile(locale, Date.now()));
}

// Links to an event. Messengers show the title and the picture; what the link holds stays in the
// browser, so there is nothing to find for search engines.
for (const locale of LOCALES) {
  const { title, description: text } = metaOf('event', locale);
  const tags = [
    `<title>${escape(title)}</title>`,
    element('meta', { name: 'robots', content: 'noindex' }),
    element('meta', { name: 'description', content: text }),
    ...Object.entries({
      'og:type': 'website',
      'og:site_name': siteName(locale),
      'og:title': title,
      'og:description': text,
      'og:image': IMAGE,
      'og:locale': OG_LOCALES[locale],
    }).map(([property, content]) => element('meta', { property, content })),
    element('meta', { name: 'twitter:card', content: 'summary_large_image' }),
  ].join('\n    ');
  let html = shell;
  html = replaceOnce(html, /<html [^>]*>/, `<html lang="${locale}" dir="${direction(locale)}">`);
  html = replaceOnce(html, /<meta name="description"[^>]*>\s*/, '');
  html = replaceOnce(html, /<title>.*?<\/title>/, tags);
  html = replaceOnce(html, `href="${manifestOf('fa')}"`, `href="${manifestOf(locale)}"`);
  await write(to('event', locale), 'index.html', html);
}

const guide: string[] = [];
for (const locale of LOCALES) {
  for (const target of TARGETS) {
    const { page, main } = render(target, locale);
    const entry = VIEW_FILES[target.split('/')[0]!];
    const styles = entry ? stylesOf(manifest, entry).filter((href) => !shell.includes(href)) : [];
    let html = shell;
    html = replaceOnce(html, /<html [^>]*>/, `<html lang="${locale}" dir="${direction(locale)}">`);
    html = replaceOnce(html, /<meta name="description"[^>]*>\s*/, '');
    html = replaceOnce(html, /<title>.*?<\/title>/, head(target, locale, styles));
    html = replaceOnce(html, '<div id="root"></div>', `<div id="root">${page}</div>`);
    html = replaceOnce(html, `href="${manifestOf('fa')}"`, `href="${manifestOf(locale)}"`);
    const address = to(target, locale);
    const { title, description: text } = metaOf(target, locale);
    const heading = main.includes('<h1') ? '' : `# ${title}\n\n`;
    const markdown = `${heading}${toMarkdown(main, brand.url)}\n---\n${full(target, locale)}\n`;
    await write(address, 'index.html', html);
    await write(address, 'index.md', markdown);
    // Persian visitors may write the language by hand, as in the other addresses.
    if (target === 'month' && locale === 'fa') await write(`${address}fa/`, 'index.html', html);
    if (locale === 'en') guide.push(`<!-- ${title}: ${text} -->\n\n${markdown}`);
  }
}

const languages = { fa: 'Persian', de: 'German', en: 'English' };
const list = (targets: readonly Target[], locale: Locale) =>
  targets
    .map((target) => {
      const { title, description: text } = metaOf(target, locale);
      return `- [${title.split(' | ')[0]}](${full(target, locale)}index.md): ${text}`;
    })
    .join('\n');
const chapters = (book: string) => PAGES.filter((page) => page.split('/')[0] === book);
const root = import.meta.env.BASE_URL;
await write(
  root,
  'llms.txt',
  `# ${brand.name} (${brand.nativeName})

> ${metaOf('month', 'en').description}

${brand.name} is a free calendar with public source code (${brand.repository}) by ${brand.author.name}. Every page exists in Persian, German and English under /fa/, /de/ and /en/, and as Markdown under the same address with "index.md". Examples for "today" and the year of the occasions are from the day on which the website was last updated. All pages in one file: ${new URL(`${root}llms-full.txt`, brand.url).href}

## How calendars are calculated

${list(chapters('science'), 'en')}

## History of calendars

${list(chapters('history'), 'en')}

## Calendar

${list(['month', ...chapters('calendar'), 'nowruz', 'ramadan', 'converter', 'age', 'occasions', 'subscribe', 'install', 'about'], 'en')}

The public holidays of Iran as a calendar file (iCalendar): ${holidayAddress('en')}

## Optional

${LOCALES.filter((locale) => locale !== 'en')
  .map((locale) => `- [${languages[locale]} version](${full('month', locale)}index.md)`)
  .join('\n')}
`,
);
await write(root, 'llms-full.txt', guide.join('\n\n'));
await write(
  root,
  'robots.txt',
  `# Everyone is welcome, also programs that answer questions. For them, there is ${new URL(`${root}llms.txt`, brand.url).href}
User-agent: *
Allow: /

Sitemap: ${new URL(`${root}sitemap.xml`, brand.url).href}
`,
);
await write(
  root,
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${TARGETS.flatMap((target) =>
  LOCALES.map(
    (locale) => `  <url>
    <loc>${full(target, locale)}</loc>
${alternates(target)
  .map(([hreflang, href]) => `    ${element('xhtml:link', { rel: 'alternate', hreflang, href })}`)
  .join('\n')}
  </url>`,
  ),
).join('\n')}
</urlset>
`,
);
await write(
  root,
  '404.html',
  replaceOnce(
    replaceOnce(shell, /<script type="module"[^>]*><\/script>\s*/, ''),
    '<div id="root"></div>',
    `<div id="root"><main class="missing">${LOCALES.map((locale) => {
      const l10n = createLocalizer(locale, 'latin');
      return `<p lang="${locale}" dir="${direction(locale)}">${escape(l10n.text('page.missing'))} <a href="${to('month', locale)}">${siteName(locale)}</a></p>`;
    }).join('')}</main></div>`,
  ),
);
await rm(join(DIST, '.vite'), { recursive: true });
console.log(`${LOCALES.length * TARGETS.length} pages written`);
