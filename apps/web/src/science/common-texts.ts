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
};

export const COMMON: Record<Locale, Texts> = { en, de, fa };
