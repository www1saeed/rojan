import type { Locale } from '@rojan/localization';

const en = {
  lead: 'Three calendars, three sets of rules, and no formula that leads directly from one to the other. The trick: count the days. Every day has a number, and each calendar only has to know that number.',
  ribbonTitle: 'One day, three calendars',
  ribbonText:
    'The months of the three calendars pass by each other, but every day is in all of them. Enter a date, or drag the ribbons.',
  ribbonLabel: 'Months of the three calendars around the chosen day',
  dayNumber: 'Day number',
  dayOfYear: 'Day of the year',
  earlier: 'Day before',
  later: 'Next day',
  numberText:
    'The number is called the Julian Day Number. Astronomers have used it for a long time, because it makes it easy to calculate with days: the time between two dates is just the difference.',
  today: 'It is today.',
  yesterday: 'That was yesterday.',
  tomorrow: 'That is tomorrow.',
  past: 'That was {n} days ago.',
  future: 'That is in {n} days.',
  toTitle: 'Step 1: from the date to the number',
  toText:
    'How many days had passed before the date? Full years, leap days, full months and the days of the month add up. For {date}:',
  'base.solar-hijri': 'Start of the count: the day before 1 Farvardin 1',
  'base.gregorian': 'Start of the count: the day before 1 January 1',
  years: '{n} full years of 365 days',
  'leap.solar-hijri': 'Leap days in them: (8 × {year} + 21) ÷ 33, rounded down',
  'leap.gregorian': 'Leap days in them: every 4th year, without every 100th, but with every 400th',
  months: 'Full months before {month}',
  day: 'Days in {month}',
  'monthStart.official': 'First day of {month}, as announced in Iran',
  'monthStart.calculated': 'First day of {month}, calculated',
  dayMinusOne: 'Days since then',
  lunar:
    'The months of the lunar calendar follow the crescent moon, which has to be seen. So for announced months, Rojan looks up their beginning in a table. For all others it uses a calculation with 11 leap years in 30 years, which can be off by a day or two.',
  weekdayTitle: 'Step 2: the day of the week',
  weekdayText:
    'Weeks go on without a gap, in every calendar. So the remainder after division by 7 is enough. Here Sunday is 0.',
  backTitle: 'Step 3: from the number to all calendars',
  backText:
    'Now the same way back. Find the year in which the number lies, and count the day within the year. Then take away full months until the day of the month is left.',
  yearStart: 'Year {year} begins with number',
  dayOfYearIs: '{n} − {start} + 1 = day of the year',
  before: 'less the days of full months',
  result: 'Day of the month',
  status: 'This month is calculated and can differ from the official date by a day or two.',
  sources:
    'Every line of the sum is tested: for days from {first} to {last} it leads to the number that Rojan uses. The day numbers are those of astronomy, in which 1 January 2000 is 2 451 545. Here a day begins at midnight, not at noon as in astronomy. The announced lunar months come from the official calendar of Iran.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  lead: 'Drei Kalender, drei Regelwerke und keine Formel, die direkt von einem zum anderen führt. Der Trick: die Tage zählen. Jeder Tag hat eine Nummer, und jeder Kalender muss nur diese Nummer kennen.',
  ribbonTitle: 'Ein Tag, drei Kalender',
  ribbonText:
    'Die Monate der drei Kalender ziehen aneinander vorbei, aber jeder Tag kommt in allen vor. Gib ein Datum ein oder ziehe die Bänder.',
  ribbonLabel: 'Monate der drei Kalender rund um den gewählten Tag',
  dayNumber: 'Tageszahl',
  dayOfYear: 'Tag des Jahres',
  earlier: 'Tag davor',
  later: 'Nächster Tag',
  numberText:
    'Die Nummer heißt Julianische Tageszahl. Astronomen verwenden sie seit Langem, denn mit ihr lässt sich leicht rechnen: Der Abstand zwischen zwei Daten ist einfach die Differenz.',
  today: 'Das ist heute.',
  yesterday: 'Das war gestern.',
  tomorrow: 'Das ist morgen.',
  past: 'Das war vor {n} Tagen.',
  future: 'Das ist in {n} Tagen.',
  toTitle: 'Schritt 1: vom Datum zur Nummer',
  toText:
    'Wie viele Tage waren vor dem Datum vergangen? Volle Jahre, Schalttage, volle Monate und die Tage des Monats werden addiert. Für den {date}:',
  'base.solar-hijri': 'Beginn der Zählung: der Tag vor dem 1. Farwardin 1',
  'base.gregorian': 'Beginn der Zählung: der Tag vor dem 1. Januar 1',
  years: '{n} volle Jahre zu 365 Tagen',
  'leap.solar-hijri': 'Schalttage darin: (8 × {year} + 21) ÷ 33, abgerundet',
  'leap.gregorian': 'Schalttage darin: jedes 4. Jahr, ohne jedes 100., aber mit jedem 400.',
  months: 'Volle Monate vor {month}',
  day: 'Tage im {month}',
  'monthStart.official': 'Erster Tag des {month}, im Iran bekannt gegeben',
  'monthStart.calculated': 'Erster Tag des {month}, berechnet',
  dayMinusOne: 'Tage seitdem',
  lunar:
    'Die Monate des Mondkalenders folgen der Mondsichel, und die muss gesehen werden. Für bekannt gegebene Monate schlägt Rojan den Beginn deshalb in einer Tabelle nach. Für alle anderen gilt eine Rechnung mit 11 Schaltjahren in 30 Jahren, die um ein bis zwei Tage abweichen kann.',
  weekdayTitle: 'Schritt 2: der Wochentag',
  weekdayText:
    'Die Wochen laufen in jedem Kalender ohne Lücke weiter. Deshalb genügt der Rest beim Teilen durch 7. Der Sonntag ist hier 0.',
  backTitle: 'Schritt 3: von der Nummer in alle Kalender',
  backText:
    'Jetzt derselbe Weg zurück. Suche das Jahr, in dem die Nummer liegt, und zähle den Tag im Jahr. Ziehe dann volle Monate ab, bis der Tag des Monats übrig bleibt.',
  yearStart: 'Das Jahr {year} beginnt mit Nummer',
  dayOfYearIs: '{n} − {start} + 1 = Tag des Jahres',
  before: 'abzüglich der Tage voller Monate',
  result: 'Tag des Monats',
  status: 'Dieser Monat ist berechnet und kann um ein bis zwei Tage vom amtlichen Datum abweichen.',
  sources:
    'Jede Zeile der Summe ist getestet: Für Tage von {first} bis {last} führt sie zu der Nummer, mit der Rojan arbeitet. Es sind die Tageszahlen der Astronomie, in denen der 1. Januar 2000 die 2 451 545 ist. Ein Tag beginnt hier um Mitternacht und nicht wie in der Astronomie am Mittag. Die bekannt gegebenen Mondmonate stammen aus dem amtlichen Kalender des Iran.',
};

const fa: Texts = {
  lead: 'سه تقویم، سه دسته قاعده، و هیچ فرمولی که یک‌راست از یکی به دیگری برسد. راهش شمردن روزهاست: هر روز شماره‌ای دارد و هر تقویم فقط باید همان شماره را بشناسد.',
  ribbonTitle: 'یک روز، سه تقویم',
  ribbonText:
    'ماه‌های سه تقویم از کنار هم می‌گذرند، اما هر روز در همه آن‌ها هست. تاریخی وارد کنید یا نوارها را بکشید.',
  ribbonLabel: 'ماه‌های سه تقویم پیرامون روز انتخاب‌شده',
  dayNumber: 'شماره روز',
  dayOfYear: 'روز سال',
  earlier: 'روز پیش',
  later: 'روز بعد',
  numberText:
    'نام این شماره «روز ژولینی» است. ستاره‌شناسان از دیرباز آن را به کار می‌برند، چون حساب کردن با روزها را آسان می‌کند: فاصله دو تاریخ همان تفاضل دو شماره است.',
  today: 'همین امروز است.',
  yesterday: 'دیروز بود.',
  tomorrow: 'فردا است.',
  past: '{n} روز پیش بود.',
  future: '{n} روز دیگر است.',
  toTitle: 'گام ۱: از تاریخ به شماره',
  toText:
    'پیش از این تاریخ چند روز گذشته بود؟ سال‌های کامل، روزهای کبیسه، ماه‌های کامل و روزهای ماه با هم جمع می‌شوند. برای {date}:',
  'base.solar-hijri': 'آغاز شمارش: روز پیش از ۱ فروردین سال ۱',
  'base.gregorian': 'آغاز شمارش: روز پیش از ۱ ژانویه سال ۱',
  years: '{n} سال کامل ۳۶۵ روزه',
  'leap.solar-hijri': 'روزهای کبیسه آن‌ها: \u2066(۸ × {year} + ۲۱) ÷ ۳۳\u2069، گرد شده به پایین',
  'leap.gregorian': 'روزهای کبیسه آن‌ها: هر ۴ سال، بدون هر ۱۰۰ سال، اما با هر ۴۰۰ سال',
  months: 'ماه‌های کامل پیش از {month}',
  day: 'روزهای {month}',
  'monthStart.official': 'نخستین روز {month}، اعلام‌شده در ایران',
  'monthStart.calculated': 'نخستین روز {month}، محاسبه‌شده',
  dayMinusOne: 'روزهای پس از آن',
  lunar:
    'ماه‌های قمری پیرو هلال ماه‌اند و هلال باید دیده شود. از این رو روژان آغاز ماه‌های اعلام‌شده را در جدولی می‌جوید. برای ماه‌های دیگر محاسبه‌ای با ۱۱ سال کبیسه در ۳۰ سال به کار می‌رود که ممکن است یکی دو روز تفاوت داشته باشد.',
  weekdayTitle: 'گام ۲: روز هفته',
  weekdayText:
    'هفته‌ها در همه تقویم‌ها بی‌وقفه ادامه دارند. پس باقی‌مانده تقسیم بر ۷ کافی است. در این‌جا یکشنبه ۰ است.',
  backTitle: 'گام ۳: از شماره به همه تقویم‌ها',
  backText:
    'حالا همان راه را برمی‌گردیم. سالی را که شماره در آن است پیدا کنید و روز آن سال را بشمارید. سپس ماه‌های کامل را کم کنید تا روز ماه بماند.',
  yearStart: 'سال {year} با این شماره آغاز می‌شود',
  dayOfYearIs: '\u2066{n} − {start} + ۱\u2069 = روز سال',
  before: 'منهای روزهای ماه‌های کامل',
  result: 'روز ماه',
  status: 'این ماه محاسبه‌شده است و ممکن است با تاریخ رسمی یکی دو روز تفاوت داشته باشد.',
  sources:
    'هر سطر این جمع آزموده شده است: برای روزهای {first} تا {last} به همان شماره‌ای می‌رسد که روژان با آن کار می‌کند. این‌ها شماره‌های روز در ستاره‌شناسی‌اند که در آن ۱ ژانویه ۲۰۰۰ برابر ۲۴۵۱۵۴۵ است. در این‌جا روز از نیمه‌شب آغاز می‌شود، نه مانند ستاره‌شناسی از ظهر. ماه‌های قمری اعلام‌شده از تقویم رسمی ایران است.',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
