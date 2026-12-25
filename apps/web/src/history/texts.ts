import type { Locale } from '@rojan/localization';

const en = {
  title: 'A history of the calendar',
  lead: 'Where does the calendar come from? From month names on ancient shards to the law of 1925, and to neighbours who solved the same problem in another way.',
  timeline: 'Two and a half thousand years of Iranian calendars',
  'timeline.about':
    'Kings, astronomers, a tax reform and three laws, and your year in all their eras.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  title: 'Geschichte des Kalenders',
  lead: 'Woher kommt der Kalender? Von Monatsnamen auf alten Scherben bis zum Gesetz von 1925, und zu Nachbarn, die dieselbe Aufgabe anders gelöst haben.',
  timeline: 'Zweieinhalb Jahrtausende iranischer Kalender',
  'timeline.about':
    'Könige, Astronomen, eine Steuerreform und drei Gesetze, und dein Jahr in all ihren Zählungen.',
};

const fa: Texts = {
  title: 'تاریخ تقویم',
  lead: 'تقویم از کجا آمده است؟ از نام ماه‌ها روی سفال‌های کهن تا قانون ۱۳۰۴، و همسایگانی که همین مسئله را به شیوه‌ای دیگر حل کرده‌اند.',
  timeline: 'دو هزار و پانصد سال تقویم ایرانی',
  'timeline.about': 'شاهان، اخترشناسان، یک اصلاح مالیاتی و سه قانون، و سال شما در همه این مبدأها.',
};

/** Title and overview. */
export const BOOK: Record<Locale, Texts> = { en, de, fa };
