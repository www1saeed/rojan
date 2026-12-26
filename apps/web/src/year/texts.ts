import type { Locale } from '@rojan/localization';

const en = {
  title: 'Persian calendar {year}',
  lead: 'All twelve months of the solar year {year} with the public holidays of Iran, as in the official calendar.',
  begins: 'The year {year} begins on {date} and has {days} days. {leap}',
  leap: 'It is a leap year: Esfand has 30 days.',
  common: 'It is not a leap year: Esfand has 29 days.',
  count:
    'It has {count} days that are public holidays. {free} of them fall on a Friday, which is free anyway.',
  holidays: 'Public holidays {year}',
  colours: 'Fridays and public holidays are red.',
  lunar:
    'Religious holidays follow the moon. Those with * are not final yet and can move by a day.',
  open: 'Open this year in the calendar',
  nowruz: 'When the year begins, to the second',
  occasions: 'All occasions with search',
  other: 'Calendar {year}',
};
export type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  title: 'Persischer Kalender {year}',
  lead: 'Alle zwölf Monate des Sonnenjahres {year} mit den gesetzlichen Feiertagen Irans, wie im amtlichen Kalender.',
  begins: 'Das Jahr {year} beginnt am {date} und hat {days} Tage. {leap}',
  leap: 'Es ist ein Schaltjahr: Der Esfand hat 30 Tage.',
  common: 'Es ist kein Schaltjahr: Der Esfand hat 29 Tage.',
  count:
    'An {count} Tagen ist gesetzlicher Feiertag. {free} davon fallen auf einen Freitag, der ohnehin frei ist.',
  holidays: 'Gesetzliche Feiertage {year}',
  colours: 'Freitage und gesetzliche Feiertage sind rot.',
  lunar:
    'Religiöse Feiertage folgen dem Mond. Die mit * stehen noch nicht endgültig fest und können sich um einen Tag verschieben.',
  open: 'Dieses Jahr im Kalender öffnen',
  nowruz: 'Wann das Jahr beginnt, auf die Sekunde',
  occasions: 'Alle Anlässe mit Suche',
  other: 'Kalender {year}',
};

const fa: Texts = {
  title: 'تقویم سال {year}',
  lead: 'هر دوازده ماه سال {year} هجری شمسی با تعطیلات رسمی ایران، مطابق تقویم رسمی کشور.',
  begins: 'سال {year} از {date} آغاز می‌شود و {days} روز دارد. {leap}',
  leap: 'این سال کبیسه است و اسفند ۳۰ روز دارد.',
  common: 'این سال کبیسه نیست و اسفند ۲۹ روز دارد.',
  count: '{count} روز آن تعطیل رسمی است که {free} روزش به جمعه می‌افتد.',
  holidays: 'تعطیلات رسمی سال {year}',
  colours: 'جمعه‌ها و تعطیلات رسمی قرمز هستند.',
  lunar:
    'تعطیلات مذهبی از ماه پیروی می‌کنند. آنهایی که * دارند هنوز قطعی نیستند و ممکن است یک روز جابه‌جا شوند.',
  open: 'باز کردن این سال در تقویم',
  nowruz: 'لحظه تحویل سال، تا ثانیه',
  occasions: 'همه مناسبت‌ها با جست‌وجو',
  other: 'تقویم {year}',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
