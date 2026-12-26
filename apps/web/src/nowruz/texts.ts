import type { Locale } from '@rojan/localization';

const en = {
  title: 'Nowruz {year}',
  lead: 'The Persian new year begins at one moment for the whole world: when the sun crosses the equator and spring begins.',
  moment: 'In Iran, the year {year} begins on {weekday}, {date}, at {time}.',
  momentAbout: 'In Iran, the year {year} begins on {weekday}, {date}, at about {time}.',
  first: 'Its first day, 1 Farvardin, is {weekday}, {date}.',
  begun: 'Happy Nowruz! The year {year} has begun.',
  yours: 'Where you are',
  official: 'Announced in the official calendar of Iran',
  calculated:
    'Calculated. The official calendar usually announces the exact second some months before.',
  why: 'Why the year begins at this moment',
  worldTitle: 'The moment around the world',
  worldText:
    'Everyone celebrates at the same moment, but clocks show different times. In some places it is already the next day.',
  place: 'Place',
  dayColumn: 'Day',
  timeColumn: 'Time',
  other: 'Find another city',
  remindTitle: 'Do not miss the moment',
  remindText:
    'Rojan puts the moment into your events and reminds you ten minutes before and at the moment.',
  add: 'Add to my events',
  greeting: 'has begun. Happy new year!',
  until: 'begins in',
  remind: 'Remind me',
  added: 'In your events',
  file: 'Save for another calendar',
  eventTitle: 'Nowruz {year}: the year begins',
  yearsTitle: 'The next years',
  year: 'Year',
  begins: 'Begins, time in Iran',
  about: 'about {time}',
};
export type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  title: 'Nouruz {year}',
  lead: 'Das persische Neujahr beginnt für die ganze Welt im selben Moment: wenn die Sonne den Äquator überquert und der Frühling anfängt.',
  moment: 'Im Iran beginnt das Jahr {year} am {weekday}, {date}, um {time} Uhr.',
  momentAbout: 'Im Iran beginnt das Jahr {year} am {weekday}, {date}, um etwa {time} Uhr.',
  first: 'Sein erster Tag, der 1. Farwardin, ist {weekday}, der {date}.',
  begun: 'Frohes Nouruz! Das Jahr {year} hat begonnen.',
  yours: 'Bei dir',
  official: 'Im amtlichen Kalender Irans bekannt gegeben',
  calculated:
    'Berechnet. Die genaue Sekunde gibt der amtliche Kalender meist einige Monate vorher bekannt.',
  why: 'Warum das Jahr in diesem Moment beginnt',
  worldTitle: 'Der Moment in aller Welt',
  worldText:
    'Alle feiern im selben Moment, aber die Uhren zeigen Verschiedenes. Mancherorts ist schon der nächste Tag.',
  place: 'Ort',
  dayColumn: 'Tag',
  timeColumn: 'Uhrzeit',
  other: 'Andere Stadt suchen',
  remindTitle: 'Den Moment nicht verpassen',
  remindText:
    'Rojan trägt den Moment in deine Termine ein und erinnert dich zehn Minuten vorher und zum Zeitpunkt selbst.',
  add: 'Als Termin eintragen',
  greeting: 'hat begonnen. Ein frohes neues Jahr!',
  until: '· noch',
  remind: 'Erinnere mich',
  added: 'In deinen Terminen',
  file: 'Für anderen Kalender speichern',
  eventTitle: 'Nouruz {year}: Jahreswechsel',
  yearsTitle: 'Die nächsten Jahre',
  year: 'Jahr',
  begins: 'Beginn, Uhrzeit im Iran',
  about: 'etwa {time}',
};

const fa: Texts = {
  title: 'نوروز {year}',
  lead: 'سال نو ایرانی در همه جهان در یک لحظه آغاز می‌شود: هنگامی که خورشید از استوا می‌گذرد و بهار می‌رسد.',
  moment: 'لحظه تحویل سال {year} به وقت ایران {weekday} {date} ساعت {time} است.',
  momentAbout: 'لحظه تحویل سال {year} به وقت ایران {weekday} {date} حدود ساعت {time} است.',
  first: 'نخستین روز سال، ۱ فروردین، {weekday} {date} است.',
  begun: 'نوروزتان پیروز! سال {year} آغاز شد.',
  yours: 'به وقت شما',
  official: 'اعلام‌شده در تقویم رسمی کشور',
  calculated: 'محاسبه‌شده. تقویم رسمی معمولاً چند ماه پیش از آن ثانیه دقیق را اعلام می‌کند.',
  why: 'چرا سال در این لحظه نو می‌شود',
  worldTitle: 'لحظه تحویل سال در جهان',
  worldText:
    'همه در یک لحظه جشن می‌گیرند، اما ساعت‌ها فرق دارند. در بعضی جاها روز بعد آغاز شده است.',
  place: 'مکان',
  dayColumn: 'روز',
  timeColumn: 'ساعت',
  other: 'جست‌وجوی شهر دیگر',
  remindTitle: 'لحظه تحویل سال را از دست ندهید',
  remindText:
    'روژان این لحظه را در رویدادهای شما ثبت می‌کند و ده دقیقه پیش از آن و در همان لحظه یادآوری می‌کند.',
  add: 'افزودن به رویدادهای من',
  greeting: 'آغاز شد. نوروزتان پیروز!',
  until: '· تا تحویل سال',
  remind: 'یادآوری کن',
  added: 'در رویدادهای شماست',
  file: 'ذخیره برای تقویم دیگر',
  eventTitle: 'نوروز {year}: تحویل سال',
  yearsTitle: 'سال‌های آینده',
  year: 'سال',
  begins: 'لحظه تحویل به وقت ایران',
  about: 'حدود {time}',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
