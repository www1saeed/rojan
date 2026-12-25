import type { Locale } from '@rojan/localization';

const en = {
  title: 'A history of the calendar',
  lead: 'Where does the calendar come from? From month names on ancient shards to the law of 1925, and to neighbours who solved the same problem in another way.',
  timeline: 'Two and a half thousand years of Iranian calendars',
  'timeline.about':
    'Kings, astronomers, a tax reform and three laws, and your year in all their eras.',
  zodiac: 'Signs and constellations',
  'zodiac.about':
    'Why the first month was once called Hamal, and what the sun is really in front of today.',
  chinese: 'The Chinese calendar',
  'chinese.about':
    'Moon and sun at once: when a thirteenth month is needed, and why its new year jumps.',
  easter: 'Why Easter moves',
  'easter.about':
    'Spring, full moon, Sunday: how the date is found, and why the orthodox churches often celebrate later.',
  lunar: 'The Hijri lunar calendar',
  'lunar.about':
    'Why no month is added, who chose the year one, and how astronomers tamed the moon.',
  maya: 'The Maya calendar',
  'maya.about':
    'Three rings that turn into each other, a count of days over thousands of years, and what happened in 2012.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  title: 'Geschichte des Kalenders',
  lead: 'Woher kommt der Kalender? Von Monatsnamen auf alten Scherben bis zum Gesetz von 1925, und zu Nachbarn, die dieselbe Aufgabe anders gelöst haben.',
  timeline: 'Zweieinhalb Jahrtausende iranischer Kalender',
  'timeline.about':
    'Könige, Astronomen, eine Steuerreform und drei Gesetze, und dein Jahr in all ihren Zählungen.',
  zodiac: 'Tierkreis und Sternbilder',
  'zodiac.about':
    'Warum der erste Monat einst Hamal hieß, und vor welchen Sternen die Sonne heute wirklich steht.',
  chinese: 'Der chinesische Kalender',
  'chinese.about':
    'Mond und Sonne zugleich: wann es einen dreizehnten Monat braucht, und warum das Neujahr springt.',
  easter: 'Warum Ostern wandert',
  'easter.about':
    'Frühling, Vollmond, Sonntag: wie der Termin entsteht, und warum orthodoxe Kirchen oft später feiern.',
  lunar: 'Der islamische Mondkalender',
  'lunar.about':
    'Warum kein Monat eingeschoben wird, wer das Jahr eins wählte, und wie Astronomen den Mond zähmten.',
  maya: 'Der Maya-Kalender',
  'maya.about':
    'Drei Ringe, die ineinandergreifen, eine Zählung über Jahrtausende, und was 2012 geschah.',
};

const fa: Texts = {
  title: 'تاریخ تقویم',
  lead: 'تقویم از کجا آمده است؟ از نام ماه‌ها روی سفال‌های کهن تا قانون ۱۳۰۴، و همسایگانی که همین مسئله را به شیوه‌ای دیگر حل کرده‌اند.',
  timeline: 'دو هزار و پانصد سال تقویم ایرانی',
  'timeline.about': 'شاهان، اخترشناسان، یک اصلاح مالیاتی و سه قانون، و سال شما در همه این مبدأها.',
  zodiac: 'برج‌ها و صورت‌های فلکی',
  'zodiac.about':
    'چرا نخستین ماه روزگاری حمل نام داشت و خورشید امروز به‌راستی در برابر کدام ستاره‌هاست.',
  chinese: 'تقویم چینی',
  'chinese.about': 'ماه و خورشید با هم: چه هنگام ماه سیزدهمی لازم است و چرا سال نو آن می‌پرد.',
  easter: 'چرا عید پاک جابه‌جا می‌شود',
  'easter.about':
    'بهار، ماه کامل، یک‌شنبه: تاریخ آن چگونه پیدا می‌شود و چرا کلیساهای ارتدوکس اغلب دیرتر جشن می‌گیرند.',
  lunar: 'تقویم هجری قمری',
  'lunar.about':
    'چرا ماهی افزوده نمی‌شود، سال یک را چه کسی برگزید و اخترشناسان ماه را چگونه رام کردند.',
  maya: 'تقویم مایا',
  'maya.about': 'سه حلقه که در هم می‌چرخند، شمارش روزها در هزاران سال و آنچه در ۲۰۱۲ گذشت.',
};

/** Title and overview. */
export const BOOK: Record<Locale, Texts> = { en, de, fa };
