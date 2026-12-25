import type { Locale } from '@rojan/localization';

/*
 * The texts of this page are kept apart from the others, so that they are loaded only with it. Those
 * of a chapter are next to it.
 */
const en = {
  title: 'How Rojan calculates',
  lead: 'What does the sky have to do with a date? Short chapters with drawings that you can move, from the orbit of the earth to the remainder of a division.',
  chapter: 'Chapter {n}',
  chapters: 'Chapters',
  overview: 'All chapters',
  previous: 'Back: {title}',
  next: 'Next: {title}',
  table: 'Show as a table',
  sources: 'Sources and accuracy',
  'new-year': 'When does the year begin?',
  'new-year.about': 'The orbit of the earth, the equinox and the noon that decides about Nowruz.',
  'leap-years': 'Which leap rule fits the sky?',
  'leap-years.about':
    'Julian, Gregorian, Persian: how far each one drifts, and a rule of your own.',
  moon: 'How does the moon make a month?',
  'moon.about': 'Phases, the first crescent, and why Ramadan passes through all seasons.',
  conversion: 'How is a date converted?',
  'conversion.about':
    'Every day has a number. It leads into all calendars and to the day of the week.',
  sun: 'What does a prayer time say about the sun?',
  'sun.about': 'The arc of the sun, the angles of the methods, and nights that are too short.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  title: 'So rechnet Rojan',
  lead: 'Was hat der Himmel mit einem Datum zu tun? Kurze Kapitel mit Grafiken zum Bewegen, von der Bahn der Erde bis zum Rest einer Division.',
  chapter: 'Kapitel {n}',
  chapters: 'Kapitel',
  overview: 'Alle Kapitel',
  previous: 'Zurück: {title}',
  next: 'Weiter: {title}',
  table: 'Als Tabelle zeigen',
  sources: 'Quellen und Genauigkeit',
  'new-year': 'Wann beginnt das Jahr?',
  'new-year.about':
    'Die Bahn der Erde, der Frühlingspunkt und der Mittag, der über Nouruz entscheidet.',
  'leap-years': 'Welche Schaltregel trifft den Himmel?',
  'leap-years.about':
    'Julianisch, gregorianisch, persisch: wie weit jede davonläuft, und eine eigene Regel.',
  moon: 'Wie macht der Mond einen Monat?',
  'moon.about': 'Phasen, die erste Sichel und warum der Ramadan durch alle Jahreszeiten wandert.',
  conversion: 'Wie wird ein Datum umgerechnet?',
  'conversion.about': 'Jeder Tag hat eine Nummer. Sie führt in alle Kalender und zum Wochentag.',
  sun: 'Was sagt eine Gebetszeit über die Sonne?',
  'sun.about': 'Der Bogen der Sonne, die Winkel der Methoden und Nächte, die zu kurz sind.',
};

const fa: Texts = {
  title: 'روژان چگونه حساب می‌کند',
  lead: 'آسمان با تاریخ چه کار دارد؟ فصل‌هایی کوتاه با شکل‌هایی که می‌توانید حرکت دهید، از مدار زمین تا باقی‌مانده یک تقسیم.',
  chapter: 'فصل {n}',
  chapters: 'فصل‌ها',
  overview: 'همه فصل‌ها',
  previous: 'قبلی: {title}',
  next: 'بعدی: {title}',
  table: 'نمایش به‌صورت جدول',
  sources: 'منابع و دقت',
  'new-year': 'سال از کی آغاز می‌شود؟',
  'new-year.about': 'مدار زمین، اعتدال بهاری و ظهری که درباره نوروز تصمیم می‌گیرد.',
  'leap-years': 'کدام قاعده کبیسه با آسمان می‌خواند؟',
  'leap-years.about': 'ژولینی، گریگوری، ایرانی: هرکدام چقدر جابه‌جا می‌شود، و قاعده‌ای از خودتان.',
  moon: 'ماه آسمان چگونه ماه تقویم را می‌سازد؟',
  'moon.about': 'اهله ماه، نخستین هلال، و این‌که چرا رمضان از همه فصل‌ها می‌گذرد.',
  conversion: 'تاریخ چگونه تبدیل می‌شود؟',
  'conversion.about': 'هر روز شماره‌ای دارد که به همه تقویم‌ها و به روز هفته راه می‌برد.',
  sun: 'اوقات شرعی از خورشید چه می‌گویند؟',
  'sun.about': 'کمان خورشید، زاویه‌های روش‌ها، و شب‌هایی که بسیار کوتاه‌اند.',
};

export const COMMON: Record<Locale, Texts> = { en, de, fa };
