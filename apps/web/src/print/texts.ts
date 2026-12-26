import type { Locale } from '@rojan/localization';

const en = {
  title: 'Print a calendar',
  lead: 'Choose what is on the paper. In the window for printing, you can also save it as a PDF.',
  sheets: 'Sheets',
  year: 'The whole year on one sheet',
  months: 'A sheet for each month, with room for notes',
  month: 'One month',
  calendar: 'Main calendar',
  yearOf: 'Year',
  also: 'Also show',
  occasions: 'All occasions from the settings, not only holidays',
  own: 'My own events',
  ownHint: 'Whoever sees the paper can read them.',
  print: 'Print or save as PDF',
  paper: 'The sheets are made for A4 in portrait format.',
  failed: 'Printing is not possible here.',
  notes: 'Notes',
  preview: 'Preview',
  more: '{count} more',
  calculated: 'Dates of the moon and holidays of this year are partly calculated and not official.',
  star: '* not final yet, can move by a day',
};
export type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  title: 'Kalender drucken',
  lead: 'Wähle, was auf dem Papier steht. Im Druckfenster kannst du den Kalender auch als PDF speichern.',
  sheets: 'Blätter',
  year: 'Das ganze Jahr auf einem Blatt',
  months: 'Ein Blatt für jeden Monat, mit Platz für Notizen',
  month: 'Ein einzelner Monat',
  calendar: 'Hauptkalender',
  yearOf: 'Jahr',
  also: 'Auch zeigen',
  occasions: 'Alle Anlässe aus den Einstellungen, nicht nur Feiertage',
  own: 'Meine eigenen Termine',
  ownHint: 'Wer das Papier sieht, kann sie lesen.',
  print: 'Drucken oder als PDF speichern',
  paper: 'Die Blätter sind für A4 im Hochformat gemacht.',
  failed: 'Drucken ist hier nicht möglich.',
  notes: 'Notizen',
  preview: 'Vorschau',
  more: '{count} weitere',
  calculated:
    'Mondkalender und Feiertage dieses Jahres sind teilweise berechnet und nicht amtlich.',
  star: '* steht noch nicht endgültig fest, kann sich um einen Tag verschieben',
};

const fa: Texts = {
  title: 'چاپ تقویم',
  lead: 'انتخاب کنید چه چیزی روی کاغذ باشد. در پنجره چاپ می‌توانید آن را به شکل PDF هم ذخیره کنید.',
  sheets: 'برگه‌ها',
  year: 'همه سال در یک برگه',
  months: 'یک برگه برای هر ماه، با جای یادداشت',
  month: 'فقط یک ماه',
  calendar: 'تقویم اصلی',
  yearOf: 'سال',
  also: 'این‌ها هم باشد',
  occasions: 'همه مناسبت‌های انتخاب‌شده در تنظیمات، نه فقط تعطیلات',
  own: 'رویدادهای خودم',
  ownHint: 'هر کس کاغذ را ببیند می‌تواند آنها را بخواند.',
  print: 'چاپ یا ذخیره به شکل PDF',
  paper: 'برگه‌ها برای کاغذ A4 عمودی آماده شده‌اند.',
  failed: 'چاپ در اینجا ممکن نیست.',
  notes: 'یادداشت',
  preview: 'پیش‌نمایش',
  more: '{count} مورد دیگر',
  calculated: 'تاریخ‌های قمری و تعطیلات این سال تا حدی محاسبه‌شده‌اند و رسمی نیستند.',
  star: '* هنوز قطعی نیست و ممکن است یک روز جابه‌جا شود',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
