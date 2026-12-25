import type { Locale } from '@rojan/localization';

/*
 * The texts of these pages are kept apart from the others, so that they are loaded only with them.
 * Those of a page and of a chapter are next to it; these are for all of them.
 */
const en = {
  chapter: 'Chapter {n}',
  chapters: 'Chapters',
  overview: 'All chapters',
  previous: 'Back: {title}',
  next: 'Next: {title}',
  table: 'Show as a table',
  sources: 'Sources and accuracy',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  chapter: 'Kapitel {n}',
  chapters: 'Kapitel',
  overview: 'Alle Kapitel',
  previous: 'Zurück: {title}',
  next: 'Weiter: {title}',
  table: 'Als Tabelle zeigen',
  sources: 'Quellen und Genauigkeit',
};

const fa: Texts = {
  chapter: 'فصل {n}',
  chapters: 'فصل‌ها',
  overview: 'همه فصل‌ها',
  previous: 'قبلی: {title}',
  next: 'بعدی: {title}',
  table: 'نمایش به‌صورت جدول',
  sources: 'منابع و دقت',
};

export const COMMON: Record<Locale, Texts> = { en, de, fa };
