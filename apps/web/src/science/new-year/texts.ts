import type { Locale } from '@rojan/localization';

const en = {
  lead: 'The Persian year does not begin at midnight on a fixed date. It begins at a moment in the sky, and one question decides which day becomes 1 Farvardin: was it before noon or after?',
  nextEquinox: 'Next equinox, time in Tehran',
  nextDay: 'So the year {year} begins on',
  orbitTitle: 'The journey around the sun',
  orbitText:
    'Our planet needs about 365 days, 5 hours and 49 minutes from one March equinox to the next. Drag the earth along its orbit, or press play.',
  orbitLabel: 'Orbit of the earth, seen from the north. The coloured arcs are the twelve months.',
  orbitScale:
    'The orbit is to scale: nearly a circle, but the sun is not quite in its middle. The earth and the sun are drawn far too large.',
  day: 'Day of the year',
  play: 'Play',
  pause: 'Pause',
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
  near: 'Closest',
  far: 'Farthest',
  longitude: 'Position of the sun',
  distance: 'Distance to the sun',
  speed: 'Speed of the earth',
  daylight: 'Daylight in Tehran',
  millionKm: '{n} million km',
  kms: '{n} km/s',
  hours: '{h} h {m} min',
  globeLabel:
    'The earth from the side, with the sun on the left. The line is the latitude of Tehran.',
  globe: 'The part of the line in the light is the day in Tehran, the dark part is the night.',
  monthsTitle: 'Why the first six months have 31 days',
  monthsText:
    'In summer the earth is farther from the sun and moves more slowly, in winter it is closer and faster. So it needs about 186 days for the half of the orbit from spring to autumn, and only about 179 for the other half. The months follow this: six with 31 days, then five with 30, and Esfand with 29 or 30. Each one covers close to a twelfth of the orbit.',
  noonTitle: 'Noon decides',
  noonText:
    'If the equinox comes before noon in Tehran, that same day is 1 Farvardin. If it comes later, the next day is. Choose a year and watch the moment move.',
  year: 'Year',
  earlier: 'Year before',
  later: 'Next year',
  noon: 'Noon',
  equinox: 'Equinox',
  noonLabel: 'Two days with their noon and the moment of the equinox',
  before:
    'The equinox is on {date} at {time}, before noon. So this day is already 1 Farvardin {year}.',
  after:
    'The equinox is on {date} at {time}, after noon. So 1 Farvardin {year} is the next day, {day}.',
  close:
    'The equinox is on {date} at about {time}, so close to noon that this calculation cannot decide. The established calendar says {day}.',
  leapTitle: 'How leap years come about',
  leapText:
    'Each year the equinox comes almost 5 hours and 49 minutes later in the day. The dots climb, until one would cross noon. Then the old year gets a day more, 30 Esfand, and the dots start again at the bottom. No rule of four is needed: usually it takes four years, sometimes five.',
  chartLabel: 'Time of the equinox between two noons for {count} years',
  chartHint: 'Choose a dot to see that year above.',
  axis: 'Time of the equinox in Tehran',
  leapYear: 'Leap year, 366 days',
  commonYear: 'Common year, 365 days',
  ruleTitle: 'How Rojan does it',
  ruleText:
    'Rojan does not need the sky for every date. A short rule repeats after 33 years, with 8 leap years in each round. Here it is for the year {year}:',
  ruleLeap: 'The remainder is 25 or more, so {year} is a leap year.',
  ruleCommon: 'The remainder is less than 25, so {year} is a common year.',
  remainder: 'Remainder after division by 33',
  ruleCheck:
    'Is a rule like this good enough? A test compares it with the astronomical calculation for every year from {first} to {last}. All of them agree. In 1309, the equinox came within seconds of noon, and only the published calendar can settle such a case. Much further away, the rule would fail, which is why Rojan stops there.',
  date: 'Date',
  time: 'Time',
  length: 'Days',
  workings: 'Calculation for {year}',
  workEquinox: 'March equinox, Julian Date in universal time',
  workTehran: 'plus 3.5 hours for Tehran',
  workNoon: 'rounded up to the next noon: the day number of 1 Farvardin',
  workClose: 'So close to noon, the result of this calculation is not certain.',
  sources:
    'Equinox and position of the sun follow Jean Meeus, “Astronomical Algorithms”, 2nd edition, chapters 25 and 27. The times shown can be off by a few minutes. The time is the standard time of Iran, UTC+3:30, also for years in which clocks showed something else. The solar calendar has been official in Iran since 1304 (1925), so earlier years are calculated back.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  lead: 'Das persische Jahr beginnt nicht um Mitternacht an einem festen Datum. Es beginnt mit einem Augenblick am Himmel. Welcher Tag der 1. Farwardin wird, entscheidet eine einzige Frage: War es vor oder nach Mittag?',
  nextEquinox: 'Nächster Frühlingspunkt, Uhrzeit in Teheran',
  nextDay: 'Das Jahr {year} beginnt deshalb am',
  orbitTitle: 'Die Reise um die Sonne',
  orbitText:
    'Von einem Frühlingspunkt zum nächsten braucht unser Planet etwa 365 Tage, 5 Stunden und 49 Minuten. Ziehe die Erde auf ihrer Bahn oder drücke auf Abspielen.',
  orbitLabel: 'Bahn der Erde, von Norden gesehen. Die farbigen Bögen sind die zwölf Monate.',
  orbitScale:
    'Die Bahn ist maßstäblich: fast ein Kreis, nur steht die Sonne nicht ganz in der Mitte. Erde und Sonne sind viel zu groß gezeichnet.',
  day: 'Tag des Jahres',
  play: 'Abspielen',
  pause: 'Anhalten',
  spring: 'Frühling',
  summer: 'Sommer',
  autumn: 'Herbst',
  winter: 'Winter',
  near: 'Sonnennah',
  far: 'Sonnenfern',
  longitude: 'Stand der Sonne',
  distance: 'Abstand zur Sonne',
  speed: 'Tempo der Erde',
  daylight: 'Tageslicht in Teheran',
  millionKm: '{n} Mio. km',
  kms: '{n} km/s',
  hours: '{h} Std. {m} Min.',
  globeLabel:
    'Die Erde von der Seite, die Sonne steht links. Die Linie ist der Breitengrad von Teheran.',
  globe: 'Der Teil der Linie im Licht ist der Tag in Teheran, der dunkle Teil die Nacht.',
  monthsTitle: 'Warum die ersten sechs Monate 31 Tage haben',
  monthsText:
    'Im Sommer ist die Erde weiter von der Sonne entfernt und langsamer, im Winter näher und schneller. Für die halbe Bahn vom Frühling bis zum Herbst braucht sie deshalb rund 186 Tage, für die andere Hälfte nur rund 179. Die Monate folgen dem: sechs mit 31 Tagen, dann fünf mit 30 und der Esfand mit 29 oder 30. Jeder umfasst fast genau ein Zwölftel der Bahn.',
  noonTitle: 'Der Mittag entscheidet',
  noonText:
    'Liegt der Frühlingspunkt vor dem Mittag in Teheran, ist derselbe Tag der 1. Farwardin. Liegt er danach, ist es der nächste Tag. Wähle ein Jahr und sieh zu, wie der Augenblick wandert.',
  year: 'Jahr',
  earlier: 'Jahr davor',
  later: 'Nächstes Jahr',
  noon: 'Mittag',
  equinox: 'Frühlingspunkt',
  noonLabel: 'Zwei Tage mit ihrem Mittag und dem Augenblick des Frühlingspunkts',
  before:
    'Der Frühlingspunkt ist am {date} um {time} Uhr, also vor dem Mittag. Deshalb ist dieser Tag schon der 1. Farwardin {year}.',
  after:
    'Der Frühlingspunkt ist am {date} um {time} Uhr, also nach dem Mittag. Deshalb ist erst der nächste Tag, der {day}, der 1. Farwardin {year}.',
  close:
    'Der Frühlingspunkt ist am {date} gegen {time} Uhr, so nah am Mittag, dass diese Rechnung nicht entscheiden kann. Nach dem geltenden Kalender ist es der {day}.',
  leapTitle: 'Wie Schaltjahre entstehen',
  leapText:
    'Jedes Jahr kommt der Frühlingspunkt knapp 5 Stunden und 49 Minuten später am Tag. Die Punkte steigen, bis einer über den Mittag hinausginge. Dann bekommt das alte Jahr einen Tag mehr, den 30. Esfand, und die Punkte beginnen wieder unten. Eine Viererregel braucht es nicht: Meist dauert es vier Jahre, manchmal fünf.',
  chartLabel: 'Uhrzeit des Frühlingspunkts zwischen zwei Mittagen für {count} Jahre',
  chartHint: 'Wähle einen Punkt, um das Jahr oben zu sehen.',
  axis: 'Uhrzeit des Frühlingspunkts in Teheran',
  leapYear: 'Schaltjahr, 366 Tage',
  commonYear: 'Gemeinjahr, 365 Tage',
  ruleTitle: 'So macht es Rojan',
  ruleText:
    'Rojan muss nicht für jedes Datum an den Himmel sehen. Eine kurze Regel wiederholt sich nach 33 Jahren, mit 8 Schaltjahren in jeder Runde. Hier für das Jahr {year}:',
  ruleLeap: 'Der Rest ist 25 oder mehr, also ist {year} ein Schaltjahr.',
  ruleCommon: 'Der Rest ist kleiner als 25, also ist {year} ein Gemeinjahr.',
  remainder: 'Rest beim Teilen durch 33',
  ruleCheck:
    'Reicht so eine Regel? Ein Test vergleicht sie für jedes Jahr von {first} bis {last} mit der astronomischen Rechnung. Alle stimmen überein. 1309 lag der Frühlingspunkt nur Sekunden vom Mittag entfernt, und so einen Fall klärt nur der veröffentlichte Kalender. Viel weiter weg würde die Regel versagen, deshalb hört Rojan dort auf.',
  date: 'Datum',
  time: 'Uhrzeit',
  length: 'Tage',
  workings: 'Rechnung für {year}',
  workEquinox: 'Frühlingspunkt als Julianisches Datum in Weltzeit',
  workTehran: 'plus 3,5 Stunden für Teheran',
  workNoon: 'aufgerundet auf den nächsten Mittag: Tageszahl des 1. Farwardin',
  workClose: 'So nah am Mittag ist das Ergebnis dieser Rechnung nicht sicher.',
  sources:
    'Frühlingspunkt und Sonnenstand folgen Jean Meeus, „Astronomical Algorithms“, 2. Auflage, Kapitel 25 und 27. Die gezeigten Uhrzeiten können um wenige Minuten abweichen. Es gilt die Normalzeit des Iran, UTC+3:30, auch für Jahre, in denen die Uhren etwas anderes zeigten. Der Sonnenkalender ist im Iran seit 1304 (1925) amtlich, frühere Jahre sind zurückgerechnet.',
};

const fa: Texts = {
  lead: 'سال ایرانی در نیمه‌شبِ یک تاریخ ثابت آغاز نمی‌شود؛ با لحظه‌ای در آسمان آغاز می‌شود. این‌که کدام روز اول فروردین باشد به یک پرسش بستگی دارد: آن لحظه پیش از ظهر بود یا پس از آن؟',
  nextEquinox: 'لحظه تحویل سال بعد، به وقت تهران',
  nextDay: 'پس سال {year} آغاز می‌شود در',
  orbitTitle: 'سفر به دور خورشید',
  orbitText:
    'زمین از یک اعتدال بهاری تا اعتدال بهاری بعدی حدود ۳۶۵ روز و ۵ ساعت و ۴۹ دقیقه در راه است. زمین را روی مدارش بکشید یا دکمه پخش را بزنید.',
  orbitLabel: 'مدار زمین از دید شمال. کمان‌های رنگی دوازده ماه سال هستند.',
  orbitScale:
    'مدار با مقیاس درست کشیده شده است: تقریباً دایره است، اما خورشید کاملاً در مرکز آن نیست. زمین و خورشید بسیار بزرگ‌تر از اندازه واقعی‌اند.',
  day: 'روز سال',
  play: 'پخش',
  pause: 'توقف',
  spring: 'بهار',
  summer: 'تابستان',
  autumn: 'پاییز',
  winter: 'زمستان',
  near: 'نزدیک‌ترین',
  far: 'دورترین',
  longitude: 'جایگاه خورشید',
  distance: 'فاصله تا خورشید',
  speed: 'سرعت زمین',
  daylight: 'طول روز در تهران',
  millionKm: '{n} میلیون کیلومتر',
  kms: '{n} کیلومتر بر ثانیه',
  hours: '{h} ساعت و {m} دقیقه',
  globeLabel: 'زمین از پهلو؛ خورشید در سمت چپ است. خط، عرض جغرافیایی تهران است.',
  globe: 'بخش روشن خط، روز تهران است و بخش تاریک آن شب.',
  monthsTitle: 'چرا شش ماه اول ۳۱ روز دارند',
  monthsText:
    'زمین در تابستان از خورشید دورتر و کندتر است و در زمستان نزدیک‌تر و تندتر. از این رو نیمه مدار از بهار تا پاییز را در حدود ۱۸۶ روز می‌پیماید و نیمه دیگر را تنها در حدود ۱۷۹ روز. ماه‌ها هم از همین پیروی می‌کنند: شش ماه ۳۱ روزه، پنج ماه ۳۰ روزه و اسفند با ۲۹ یا ۳۰ روز. هر ماه تقریباً یک‌دوازدهم مدار است.',
  noonTitle: 'ظهر تعیین می‌کند',
  noonText:
    'اگر اعتدال بهاری پیش از ظهر تهران باشد، همان روز اول فروردین است. اگر پس از ظهر باشد، روز بعد. سالی را انتخاب کنید و جابه‌جایی این لحظه را ببینید.',
  year: 'سال',
  earlier: 'سال پیش',
  later: 'سال بعد',
  noon: 'ظهر',
  equinox: 'تحویل سال',
  noonLabel: 'دو روز با ظهر هرکدام و لحظه تحویل سال',
  before: 'تحویل سال در {date} ساعت {time} و پیش از ظهر است. پس همین روز اول فروردین {year} است.',
  after:
    'تحویل سال در {date} ساعت {time} و پس از ظهر است. پس روز بعد، یعنی {day}، اول فروردین {year} است.',
  close:
    'تحویل سال در {date} حدود ساعت {time} و آن‌قدر به ظهر نزدیک است که این محاسبه نمی‌تواند تصمیم بگیرد. در تقویم رایج، {day} است.',
  leapTitle: 'سال کبیسه چگونه پدید می‌آید',
  leapText:
    'تحویل سال هر سال نزدیک به ۵ ساعت و ۴۹ دقیقه دیرتر می‌رسد. نقطه‌ها بالا می‌روند تا جایی که یکی از ظهر بگذرد. آن‌گاه سال کهنه یک روز بیشتر می‌گیرد، یعنی ۳۰ اسفند، و نقطه‌ها دوباره از پایین آغاز می‌کنند. به قاعده چهارساله نیازی نیست: بیشتر وقت‌ها چهار سال طول می‌کشد و گاهی پنج سال.',
  chartLabel: 'ساعت تحویل سال میان دو ظهر برای {count} سال',
  chartHint: 'برای دیدن هر سال در بالا، نقطه آن را انتخاب کنید.',
  axis: 'ساعت تحویل سال در تهران',
  leapYear: 'سال کبیسه، ۳۶۶ روز',
  commonYear: 'سال عادی، ۳۶۵ روز',
  ruleTitle: 'روش روژان',
  ruleText:
    'روژان برای هر تاریخ به آسمان نگاه نمی‌کند. قاعده کوتاهی هست که هر ۳۳ سال تکرار می‌شود و در هر دور ۸ سال کبیسه دارد. برای سال {year}:',
  ruleLeap: 'باقی‌مانده ۲۵ یا بیشتر است، پس {year} کبیسه است.',
  ruleCommon: 'باقی‌مانده کمتر از ۲۵ است، پس {year} کبیسه نیست.',
  remainder: 'باقی‌مانده تقسیم بر ۳۳',
  ruleCheck:
    'آیا چنین قاعده‌ای کافی است؟ یک آزمون آن را برای همه سال‌ها از {first} تا {last} با محاسبه نجومی می‌سنجد و همه یکسان‌اند. در سال ۱۳۰۹ تحویل سال تنها چند ثانیه با ظهر فاصله داشت و چنین موردی را فقط تقویم منتشرشده روشن می‌کند. در سال‌های بسیار دورتر این قاعده خطا می‌کند؛ از همین رو روژان آن‌جا می‌ایستد.',
  date: 'تاریخ',
  time: 'ساعت',
  length: 'روزها',
  workings: 'محاسبه برای سال {year}',
  workEquinox: 'لحظه اعتدال بهاری به تاریخ ژولینی و وقت جهانی',
  workTehran: 'به‌اضافه ۳٫۵ ساعت برای تهران',
  workNoon: 'گرد شده به ظهر بعدی: شماره روز اول فروردین',
  workClose: 'با این نزدیکی به ظهر، نتیجه این محاسبه قطعی نیست.',
  sources:
    'لحظه اعتدال و جایگاه خورشید بر پایه کتاب «الگوریتم‌های نجومی» ژان میوس، ویراست دوم، فصل‌های ۲۵ و ۲۷ محاسبه شده است. ساعت‌ها ممکن است چند دقیقه خطا داشته باشند. ساعت رسمی ایران (سه‌ونیم ساعت جلوتر از ساعت جهانی) مبناست، حتی برای سال‌هایی که ساعت‌ها چیز دیگری نشان می‌دادند. تقویم خورشیدی از سال ۱۳۰۴ در ایران رسمی است و سال‌های پیش از آن به عقب حساب شده‌اند.',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
