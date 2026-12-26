import { civilDateAt } from '@rojan/calendar-core';
import { createLocalizer, type Locale } from '@rojan/localization';
import brand from '../../../../config/brand.json';
import { engine } from '../calendar';
import { BOOK as HISTORY } from '../history/texts';
import { nowruzAt } from '../nowruz/model';
import { ramadanAt } from '../ramadan/model';
import { BOOK as SCIENCE } from '../science/texts';
import { solarYear } from '../year/model';
import { CALENDAR_YEARS, type Target, type View } from './addresses';

export interface Meta {
  readonly title: string;
  readonly description: string;
}

/** For the start page, and for pages without a text of their own that could be shown in a list. */
const TEXTS: Record<
  Locale,
  Record<
    'month' | 'converter' | 'age' | 'occasions' | 'subscribe' | 'install' | 'about' | 'event',
    Meta
  >
> = {
  fa: {
    month: {
      title: 'روژان: تقویم شمسی، میلادی و قمری با مناسبت‌ها و اوقات شرعی',
      description:
        'تقویم رایگان و بدون تبلیغ با تاریخ هجری شمسی، میلادی و هجری قمری، تعطیلات رسمی، مناسبت‌ها، اوقات شرعی، رویدادهای شخصی و یادآور. بدون اینترنت و بدون حساب کاربری.',
    },
    converter: {
      title: 'تبدیل تاریخ شمسی، میلادی و قمری',
      description:
        'هر تاریخ هجری شمسی، میلادی یا هجری قمری را به دو تقویم دیگر تبدیل کنید و روز هفته آن را ببینید.',
    },
    age: {
      title: 'محاسبه سن دقیق به سال، ماه و روز (شمسی، میلادی و قمری)',
      description:
        'سن خود را با تاریخ تولد شمسی، میلادی یا قمری حساب کنید: سال، ماه و روز، شمار روزهای زندگی، روز هفته تولد و زمان تولد بعدی. رایگان و بدون ارسال داده.',
    },
    occasions: {
      title: 'تعطیلات رسمی و مناسبت‌های سال',
      description:
        'فهرست تعطیلات رسمی و مناسبت‌های ملی، مذهبی، باستانی و جهانی سال با تاریخ شمسی، میلادی و قمری، با منبع.',
    },
    subscribe: {
      title: 'تعطیلات رسمی ایران در تقویم گوگل، اپل و اوت‌لوک',
      description:
        'نشانی اشتراک و فایل ICS تعطیلات رسمی ایران برای تقویم گوگل، آیفون و اوت‌لوک، با راهنمای گام‌به‌گام. رایگان، بدون حساب کاربری و با به‌روزرسانی خودکار.',
    },
    install: {
      title: 'نصب روژان روی آیفون، اندروید و رایانه',
      description:
        'روش نصب گام‌به‌گام تقویم روژان: افزودن به صفحه اصلی آیفون و آیپد، دانلود برنامه اندروید و نصب روی رایانه. رایگان و بدون حساب کاربری.',
    },
    about: {
      title: 'درباره روژان',
      description:
        'روژان چه می‌کند، چه کسی آن را می‌سازد، داده‌های تقویم از کجاست و با داده‌های شما چه می‌کند. کد آن عمومی است و تبلیغ ندارد.',
    },
    event: {
      title: 'رویداد یا کاری برای شما',
      description:
        'این پیوند یک رویداد یا فهرست کار دارد. آن را ببینید و با یک لمس به تقویم خودتان اضافه کنید: شمسی، میلادی و قمری. رایگان و بدون حساب کاربری.',
    },
  },
  de: {
    month: {
      title: 'Rojan: Persischer Kalender mit gregorianischem Datum und Hidschri',
      description:
        'Kostenloser Kalender ohne Werbung: persisches (Schamsi), gregorianisches und islamisches Datum, iranische Feiertage, Gebetszeiten, eigene Termine und Erinnerungen. Offline und ohne Konto.',
    },
    converter: {
      title: 'Persisches, gregorianisches und islamisches Datum umrechnen',
      description:
        'Rechne jedes Datum zwischen Sonnen-Hidschra (Schamsi), gregorianischem Kalender und Mond-Hidschra um, mit Wochentag.',
    },
    age: {
      title: 'Alter berechnen: Jahre, Monate und Tage, auch persisch',
      description:
        'Berechne das Alter aus dem Geburtsdatum im persischen, gregorianischen oder islamischen Kalender: Jahre, Monate, Tage, gelebte Tage, Wochentag der Geburt und nächster Geburtstag.',
    },
    occasions: {
      title: 'Iranische Feiertage und Anlässe des Jahres',
      description:
        'Gesetzliche Feiertage Irans und nationale, religiöse, altiranische und internationale Anlässe, mit persischem, gregorianischem und islamischem Datum und Quellen.',
    },
    subscribe: {
      title: 'Iranische Feiertage für Google Kalender, Apple und Outlook',
      description:
        'Abonniere die gesetzlichen Feiertage Irans in Google Kalender, auf dem iPhone oder in Outlook, oder lade sie als ICS-Datei. Mit Anleitung, kostenlos, ohne Konto und mit späteren Korrekturen.',
    },
    install: {
      title: 'Rojan installieren: iPhone, Android und Computer',
      description:
        'Schritt für Schritt: den persischen Kalender Rojan zum Home-Bildschirm von iPhone und iPad hinzufügen, die Android-App herunterladen oder ihn am Computer installieren. Kostenlos und ohne Konto.',
    },
    about: {
      title: 'Über Rojan',
      description:
        'Was Rojan kann, wer es macht, woher die Kalenderdaten kommen und was mit deinen Daten geschieht. Mit öffentlichem Quellcode und ohne Werbung.',
    },
    event: {
      title: 'Ein Termin oder Aufgaben für dich',
      description:
        'Dieser Link enthält einen Termin oder Aufgaben. Sieh sie dir an und übernimm sie mit einem Tipp in deinen Kalender: persisch, gregorianisch und islamisch. Kostenlos und ohne Konto.',
    },
  },
  en: {
    month: {
      title: 'Rojan: Persian calendar with Gregorian and Hijri dates',
      description:
        'A free calendar without ads: Persian (Shamsi), Gregorian and Islamic dates, Iranian public holidays, prayer times, your own events and reminders. It works offline and needs no account.',
    },
    converter: {
      title: 'Convert Persian, Gregorian and Islamic dates',
      description:
        'Convert any date between the Solar Hijri (Shamsi), Gregorian and Lunar Hijri calendars, and see its day of the week.',
    },
    age: {
      title: 'Age calculator: years, months and days, also in the Persian calendar',
      description:
        'Calculate an age from a date of birth in the Persian, Gregorian or Islamic calendar: years, months, days, days lived, weekday of birth and the next birthday. Free, and nothing is sent.',
    },
    occasions: {
      title: 'Iranian public holidays and occasions of the year',
      description:
        'Public holidays of Iran and national, religious, ancient and international occasions, with Persian, Gregorian and Islamic dates and their sources.',
    },
    subscribe: {
      title: 'Iranian holidays for Google Calendar, Apple and Outlook',
      description:
        'Subscribe to the public holidays of Iran in Google Calendar, on an iPhone or in Outlook, or download them as an ICS file. With a guide, free, without an account and with later corrections.',
    },
    install: {
      title: 'Install Rojan on iPhone, Android and computer',
      description:
        'Step by step: add the Persian calendar Rojan to the home screen of an iPhone or iPad, download the Android app, or install it on a computer. Free and without an account.',
    },
    about: {
      title: 'About Rojan',
      description:
        'What Rojan can do, who makes it, where its calendar data comes from and what happens to yours. With public source code and without ads.',
    },
    event: {
      title: 'An event or tasks for you',
      description:
        'This link holds an event or tasks. Look at them and add them to your own calendar with one tap: Persian, Gregorian and Islamic. Free and without an account.',
    },
  },
};

const RAMADAN: Record<Locale, Meta> = {
  en: {
    title: 'Ramadan {year}: fasting times for your city',
    description:
      'Ramadan {year} is expected to begin on {date}. End of Sahar and Iftar for every day and every city, to print or share.',
  },
  de: {
    title: 'Ramadan {year}: Fastenzeiten für deine Stadt',
    description:
      'Der Ramadan {year} beginnt voraussichtlich am {date}. Ende von Sahar und Iftar für jeden Tag und jede Stadt, zum Drucken oder Teilen.',
  },
  fa: {
    title: 'ماه رمضان {year}: اوقات سحر و افطار شهر شما',
    description:
      'ماه رمضان {year} به احتمال زیاد {date} آغاز می‌شود. پایان سحر و زمان افطار برای هر روز و هر شهر، برای چاپ یا هم‌رسانی.',
  },
};

const NOWRUZ: Record<Locale, Meta> = {
  fa: {
    title: 'نوروز {year}: ساعت دقیق تحویل سال و شمارش معکوس',
    description:
      'لحظه تحویل سال {year} به وقت ایران و شهرهای جهان، شمارش معکوس تا نوروز، یادآور و زمان تحویل سال‌های آینده.',
  },
  de: {
    title: 'Nouruz {year}: Datum, Uhrzeit und Countdown',
    description:
      'Wann das persische Neujahr {year} beginnt: Datum und genaue Uhrzeit im Iran, in Deutschland und weltweit, mit Countdown, Erinnerung und den nächsten Jahren.',
  },
  en: {
    title: 'Nowruz {year}: date, exact time and countdown',
    description:
      'When the Persian new year {year} begins: the date and exact time in Iran and around the world, with a countdown, a reminder and the next years.',
  },
};

const CALENDAR: Record<Locale, Meta> = {
  fa: {
    title: 'تقویم {year} با تعطیلات رسمی',
    description:
      'تقویم کامل سال {year} هجری شمسی: دوازده ماه در یک صفحه، تعطیلات رسمی ایران با روز هفته و تاریخ میلادی، از {first} تا {last}.',
  },
  de: {
    title: 'Persischer Kalender {year} mit Feiertagen',
    description:
      'Der persische Kalender {year} auf einer Seite: alle zwölf Monate und die gesetzlichen Feiertage Irans mit Wochentag und gregorianischem Datum, {first} bis {last}.',
  },
  en: {
    title: 'Persian calendar {year} with public holidays',
    description:
      'The Persian (Shamsi) calendar {year} on one page: all twelve months and the public holidays of Iran with weekday and Gregorian date, {first} to {last}.',
  },
};

export const siteName = (locale: Locale) => (locale === 'fa' ? brand.nativeName : brand.name);

/** What the tab, a search engine and a shared link say about a page. */
export function metaOf(target: Target, locale: Locale): Meta {
  const [view, chapter] = target.split('/') as [View, string | undefined];
  const name = siteName(locale);
  if (view === 'month') return TEXTS[locale].month;
  if (view === 'nowruz') {
    const l10n = createLocalizer(locale, locale === 'fa' ? 'persian' : 'latin');
    const year = l10n.number(nowruzAt(Date.now()).year);
    const { title, description } = NOWRUZ[locale];
    return {
      title: `${title.replace('{year}', year)} | ${name}`,
      description: description.replace('{year}', year),
    };
  }
  if (view === 'ramadan') {
    const l10n = createLocalizer(locale, locale === 'fa' ? 'persian' : 'latin');
    const { first, year } = ramadanAt(engine.toDayNumber(civilDateAt(new Date(), 'Asia/Tehran')));
    const fill = (text: string) =>
      text
        .replace('{year}', l10n.number(year))
        .replace('{date}', l10n.date(engine.fromDayNumber(first, 'gregorian')));
    const { title, description } = RAMADAN[locale];
    return { title: `${fill(title)} | ${name}`, description: fill(description) };
  }
  if (view === 'calendar') {
    const l10n = createLocalizer(locale, locale === 'fa' ? 'persian' : 'latin');
    const { year, first, last } = solarYear(Number(chapter) || CALENDAR_YEARS[0]!);
    const gregorian = createLocalizer(locale, 'latin');
    const fill = (text: string) =>
      text
        .replace('{year}', l10n.number(year))
        .replace('{first}', gregorian.date(engine.fromDayNumber(first, 'gregorian')))
        .replace('{last}', gregorian.date(engine.fromDayNumber(last, 'gregorian')));
    const { title, description } = CALENDAR[locale];
    return { title: `${fill(title)} | ${name}`, description: fill(description) };
  }
  if (view === 'science' || view === 'history') {
    const l10n = createLocalizer(locale, locale === 'fa' ? 'persian' : 'latin');
    const texts: Record<string, string> = (view === 'science' ? SCIENCE : HISTORY)[locale];
    const title = l10n.number(texts['title']!);
    if (chapter && texts[chapter]) {
      return {
        title: `${l10n.number(texts[chapter])} · ${title} | ${name}`,
        description: l10n.number(texts[`${chapter}.about`]!),
      };
    }
    return { title: `${title} | ${name}`, description: l10n.number(texts['lead']!) };
  }
  if (
    view === 'subscribe' ||
    view === 'converter' ||
    view === 'age' ||
    view === 'occasions' ||
    view === 'install' ||
    view === 'about' ||
    view === 'event'
  ) {
    const { title, description } = TEXTS[locale][view];
    return { title: title.includes(name) ? title : `${title} | ${name}`, description };
  }
  // Views of the own calendar, which are not meant to be found.
  const label = createLocalizer(locale, 'latin').text(`view.${view}`);
  return { title: `${label} | ${name}`, description: TEXTS[locale].month.description };
}
