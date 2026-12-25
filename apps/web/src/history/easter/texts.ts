import type { Locale } from '@rojan/localization';

const en = {
  lead: 'Easter is on another date every year, and in many years there are two. Like Nowruz, it depends on the beginning of spring, but it also waits for the moon and for a Sunday.',
  ruleTitle: 'Spring, full moon, Sunday',
  ruleText:
    'Easter is the first Sunday after the first full moon of spring. That sounds like astronomy, but the churches use tables: for them, spring always begins on 21 March, and the full moon is calculated with a cycle of 19 years. The western churches use the Gregorian calendar and its tables, most orthodox churches the older Julian ones. The third line shows what the sky itself would say.',
  year: 'Year',
  western: 'Western churches',
  orthodox: 'Orthodox churches',
  sky: 'In the sky',
  markSpring: 'Beginning of spring',
  markMoon: 'Full moon',
  markEaster: 'Easter Sunday',
  apart: 'Western Easter is on {western}, orthodox Easter on {orthodox}, {n} weeks later.',
  oneWeek: 'Western Easter is on {western}, orthodox Easter on {orthodox}, a week later.',
  together: 'In this year, all celebrate together on {western}.',
  skyAgrees: 'Sun and moon in the sky lead to the western date, too.',
  skyDiffers: 'By the sun and moon in the sky, it would be {sky}.',
  year2019:
    'In 2019, spring began on 20 March, and the full moon followed a few hours later. In the tables, however, the full moon was on 20 March, a day before their beginning of spring. So the churches waited for the next one, a month later.',
  twoTitle: 'Two dates, sometimes one',
  twoText:
    'The Julian 21 March is now on 3 April, and the old tables put the full moon a few days later than it is in the sky. That is why orthodox Easter is never earlier than the western one, and sometimes five weeks later. If both full moons are followed by the same Sunday, all celebrate together.',
  chartLabel: 'Dates of Easter of the western and orthodox churches around the chosen year',
  solarDate: 'Solar date',
  weeksApart: 'Weeks later',
  reformTitle: 'A calendar reform for Easter',
  reform1:
    'In 325, the Council of Nicaea decided that all should celebrate Easter on the same Sunday, after the first full moon of spring.',
  reform2:
    'But the Julian year is a little too long. In the 16th century, spring had already moved away from 21 March by ten days, and Easter with it. Pope Gregory XIII therefore had ten days left out in 1582 and new tables made for the moon. This is where the Gregorian calendar comes from, which most of the world uses today.',
  reform3:
    'At a meeting in Aleppo in Syria in 1997, churches of the east and west proposed to use the sky itself in the future: the true equinox and the true full moon, as seen from Jerusalem. The proposal has not been put into practice.',
  bullAlt: 'Printed first page with the heading Calendarium Gregorianum Perpetuum',
  bullCaption: 'The papal bull “Inter gravissimas” about the new calendar, 1582.',
  nowruzTitle: 'And Nowruz?',
  nowruzText:
    'Both festivals begin with the same event, the spring equinox. Easter takes it from a table, so its beginning of spring always stays on 21 March. Nowruz takes it from the sky, to the second. It needs neither moon nor Sunday, and so it is always on 20, 21 or 22 March.',
  nowruzLink: 'When does the year begin?',
  sources:
    'All western dates from 1900 to 2099 were compared with the list of the US Census Bureau, the orthodox and astronomical ones from 2001 to 2025, with their full moons, with the table of the World Council of Churches. For 2025, this table has 20 May as the orthodox date by mistake; 20 April is right. Some orthodox churches, such as the one in Finland, follow the western date.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  lead: 'Ostern liegt jedes Jahr auf einem anderen Datum, und in vielen Jahren gibt es zwei davon. Wie Nouruz hängt es am Frühlingsanfang, wartet aber noch auf den Mond und auf einen Sonntag.',
  ruleTitle: 'Frühling, Vollmond, Sonntag',
  ruleText:
    'Ostern ist der erste Sonntag nach dem ersten Vollmond im Frühling. Das klingt nach Astronomie, doch die Kirchen benutzen Tabellen: Für sie beginnt der Frühling immer am 21. März, und der Vollmond wird mit einem Zyklus von 19 Jahren berechnet. Die westlichen Kirchen nehmen den gregorianischen Kalender und seine Tabellen, die meisten orthodoxen die älteren julianischen. Die dritte Zeile zeigt, was der Himmel selbst sagen würde.',
  year: 'Jahr',
  western: 'Westliche Kirchen',
  orthodox: 'Orthodoxe Kirchen',
  sky: 'Am Himmel',
  markSpring: 'Frühlingsanfang',
  markMoon: 'Vollmond',
  markEaster: 'Ostersonntag',
  apart: 'Das westliche Ostern ist am {western}, das orthodoxe am {orthodox}, {n} Wochen später.',
  oneWeek: 'Das westliche Ostern ist am {western}, das orthodoxe am {orthodox}, eine Woche später.',
  together: 'In diesem Jahr feiern alle gemeinsam am {western}.',
  skyAgrees: 'Auch Sonne und Mond am Himmel führen zum westlichen Datum.',
  skyDiffers: 'Nach Sonne und Mond am Himmel wäre es der {sky}.',
  year2019:
    '2019 begann der Frühling am 20. März, und wenige Stunden danach folgte der Vollmond. In den Tabellen war der Vollmond aber am 20. März, einen Tag vor ihrem Frühlingsanfang. Also warteten die Kirchen auf den nächsten, einen Monat später.',
  twoTitle: 'Zwei Termine, manchmal einer',
  twoText:
    'Der julianische 21. März liegt heute auf dem 3. April, und die alten Tabellen setzen den Vollmond einige Tage später an, als er am Himmel ist. Deshalb liegt das orthodoxe Ostern nie vor dem westlichen und manchmal fünf Wochen danach. Folgt auf beide Vollmonde derselbe Sonntag, feiern alle gemeinsam.',
  chartLabel: 'Ostertermine der westlichen und orthodoxen Kirchen um das gewählte Jahr',
  solarDate: 'Sonnendatum',
  weeksApart: 'Wochen später',
  reformTitle: 'Eine Kalenderreform für Ostern',
  reform1:
    '325 beschloss das Konzil von Nicäa, dass alle Ostern am selben Sonntag feiern sollen, nach dem ersten Vollmond im Frühling.',
  reform2:
    'Das julianische Jahr ist aber ein wenig zu lang. Im 16. Jahrhundert hatte sich der Frühling schon um zehn Tage vom 21. März entfernt, und Ostern mit ihm. Papst Gregor XIII. ließ deshalb 1582 zehn Tage ausfallen und neue Tabellen für den Mond anlegen. So entstand der gregorianische Kalender, den heute der größte Teil der Welt benutzt.',
  reform3:
    'Bei einem Treffen in Aleppo in Syrien schlugen Kirchen aus Ost und West 1997 vor, künftig den Himmel selbst zu nehmen: die wahre Tagundnachtgleiche und den wahren Vollmond, von Jerusalem aus gesehen. Umgesetzt ist der Vorschlag bisher nicht.',
  bullAlt: 'Gedruckte erste Seite mit der Überschrift Calendarium Gregorianum Perpetuum',
  bullCaption: 'Die päpstliche Bulle „Inter gravissimas“ über den neuen Kalender, 1582.',
  nowruzTitle: 'Und Nouruz?',
  nowruzText:
    'Beide Feste beginnen mit demselben Ereignis, der Tagundnachtgleiche im Frühling. Ostern nimmt sie aus einer Tabelle, darum bleibt sein Frühlingsanfang immer der 21. März. Nouruz nimmt sie vom Himmel, auf die Sekunde. Es braucht weder Mond noch Sonntag und liegt darum immer auf dem 20., 21. oder 22. März.',
  nowruzLink: 'Wann beginnt das Jahr?',
  sources:
    'Alle westlichen Termine von 1900 bis 2099 wurden mit der Liste des US Census Bureau verglichen, die orthodoxen und astronomischen von 2001 bis 2025 samt ihren Vollmonden mit der Tabelle des Ökumenischen Rats der Kirchen. Für 2025 nennt diese Tabelle versehentlich den 20. Mai als orthodoxes Datum; richtig ist der 20. April. Einige orthodoxe Kirchen, etwa die in Finnland, folgen dem westlichen Termin.',
};

const fa: Texts = {
  lead: 'عید پاک هر سال در تاریخ دیگری است و در بسیاری از سال‌ها دو عید پاک هست. مانند نوروز به آغاز بهار بسته است، ولی منتظر ماه و یک‌شنبه هم می‌ماند.',
  ruleTitle: 'بهار، ماه کامل، یک‌شنبه',
  ruleText:
    'عید پاک نخستین یک‌شنبه پس از نخستین ماه کامل بهار است. این به اخترشناسی می‌ماند، اما کلیساها از جدول استفاده می‌کنند: برای آن‌ها بهار همیشه در ۲۱ مارس آغاز می‌شود و ماه کامل با چرخه‌ای ۱۹ساله حساب می‌شود. کلیساهای غربی تقویم گریگوری و جدول‌های آن را به کار می‌برند و بیشتر کلیساهای ارتدوکس جدول‌های کهن‌تر ژولینی را. سطر سوم نشان می‌دهد خود آسمان چه می‌گوید.',
  year: 'سال',
  western: 'کلیساهای غربی',
  orthodox: 'کلیساهای ارتدوکس',
  sky: 'در آسمان',
  markSpring: 'آغاز بهار',
  markMoon: 'ماه کامل',
  markEaster: 'یک‌شنبه عید پاک',
  apart: 'عید پاک غربی در {western} است و ارتدوکس در {orthodox}، {n} هفته دیرتر.',
  oneWeek: 'عید پاک غربی در {western} است و ارتدوکس در {orthodox}، یک هفته دیرتر.',
  together: 'در این سال همه با هم در {western} جشن می‌گیرند.',
  skyAgrees: 'خورشید و ماه در آسمان نیز به همان تاریخ غربی می‌رسند.',
  skyDiffers: 'بر پایه خورشید و ماه در آسمان، {sky} می‌شد.',
  year2019:
    'در ۲۰۱۹ بهار در ۲۰ مارس آغاز شد و چند ساعت پس از آن ماه کامل شد. اما در جدول‌ها ماه کامل در ۲۰ مارس بود، یک روز پیش از آغاز بهارِ آن‌ها. پس کلیساها تا ماه کامل بعدی، یک ماه دیرتر، صبر کردند.',
  twoTitle: 'دو تاریخ و گاهی یکی',
  twoText:
    '۲۱ مارس ژولینی امروز با ۳ آوریل برابر است و جدول‌های کهن ماه کامل را چند روز دیرتر از آسمان می‌آورند. به همین دلیل عید پاک ارتدوکس هرگز پیش از غربی نیست و گاهی پنج هفته پس از آن است. اگر پس از هر دو ماه کامل همان یک‌شنبه بیاید، همه با هم جشن می‌گیرند.',
  chartLabel: 'تاریخ عید پاک کلیساهای غربی و ارتدوکس پیرامون سال انتخاب‌شده',
  solarDate: 'تاریخ خورشیدی',
  weeksApart: 'هفته دیرتر',
  reformTitle: 'اصلاح تقویم برای عید پاک',
  reform1:
    'در سال ۳۲۵ شورای نیقیه تصمیم گرفت که همه عید پاک را در یک یک‌شنبه، پس از نخستین ماه کامل بهار، جشن بگیرند.',
  reform2:
    'اما سال ژولینی اندکی بلند است. در سده شانزدهم بهار ده روز از ۲۱ مارس دور شده بود و عید پاک نیز با آن. از این رو پاپ گریگوری سیزدهم در ۱۵۸۲ ده روز را حذف کرد و جدول‌های تازه‌ای برای ماه پدید آورد. تقویم میلادی گریگوری که امروز بیشتر جهان به کار می‌برد از همین‌جاست.',
  reform3:
    'در ۱۹۹۷ در نشستی در شهر حلب در سوریه، کلیساهای شرق و غرب پیشنهاد کردند که در آینده خود آسمان ملاک باشد: اعتدال حقیقی و ماه کامل حقیقی، آن‌گونه که از اورشلیم دیده می‌شود. این پیشنهاد هنوز اجرا نشده است.',
  bullAlt: 'صفحه نخست چاپی با عنوان Calendarium Gregorianum Perpetuum',
  bullCaption: 'فرمان پاپ درباره تقویم تازه، ۱۵۸۲ میلادی.',
  nowruzTitle: 'و نوروز؟',
  nowruzText:
    'هر دو جشن با یک رویداد آغاز می‌شوند: اعتدال بهاری. عید پاک آن را از جدول می‌گیرد و آغاز بهارش همیشه ۲۱ مارس می‌ماند. نوروز آن را از آسمان می‌گیرد، با دقت ثانیه. نه به ماه نیاز دارد و نه به یک‌شنبه و به همین دلیل همیشه در ۲۰، ۲۱ یا ۲۲ مارس است.',
  nowruzLink: 'سال از کی آغاز می‌شود؟',
  sources:
    'همه تاریخ‌های غربی از ۱۹۰۰ تا ۲۰۹۹ با فهرست اداره سرشماری آمریکا و تاریخ‌های ارتدوکس و نجومی از ۲۰۰۱ تا ۲۰۲۵ همراه با ماه‌های کاملشان با جدول شورای جهانی کلیساها مقایسه شده‌اند. این جدول برای ۲۰۲۵ به‌اشتباه ۲۰ مه را تاریخ ارتدوکس آورده است؛ ۲۰ آوریل درست است. برخی کلیساهای ارتدوکس، مانند کلیسای فنلاند، از تاریخ غربی پیروی می‌کنند.',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
