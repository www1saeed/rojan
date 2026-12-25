import type { Locale } from '@rojan/localization';

const en = {
  lead: 'Twelve moons are a year, and no month is ever added. This makes the Hijri calendar the only widely used one that follows the moon alone. How did it come to that?',
  wayTitle: 'From Arabia to today',
  'before.when': 'Before Islam',
  'before.title': 'Months that knew the seasons',
  'before.text':
    'Names such as Rabi (spring) and Ramadan (heat) refer to the weather. They suggest that a thirteenth month was once added every few years, so that the months stayed in their season. How exactly this was done, and by whom, is not certain.',
  'farewell.when': '10 AH, 631/632',
  'farewell.title': 'No added month any more',
  'farewell.text':
    'The Quran (9:36–37) speaks of twelve months and rejects moving the sacred ones. By tradition, adding months ended at the latest with the farewell pilgrimage of the Prophet. Since then, every year has twelve moons, about 354 days. Researchers disagree whether months were still added in the ten years before; Western dates for that time are therefore uncertain.',
  'era.when': '16 to 18 AH, 637 to 639',
  'era.title': 'A year one for the administration',
  'era.text':
    'A large empire needs clear dates. Under Caliph Umar, a council makes the emigration from Mecca to Medina, the hijra, the beginning of the count. The emigration itself was in Rabi I, but the year begins with Muharram as before. So the first day is 15 or 16 July 622. Some letters carry such dates even from earlier years.',
  'papyrus.when': '22 AH, 643',
  'papyrus.title': 'The date on a receipt',
  'papyrus.text':
    'One of the oldest preserved documents with a date of the new count is a receipt from Egypt, written in Greek and Arabic: Jumada I of the year 22.',
  papyrusAlt: 'Brown papyrus with several lines of Greek and Arabic writing',
  papyrusCaption: 'Papyrus PERF 558 from Heracleopolis in Egypt.',
  'tax.when': '9th century',
  'tax.title': 'The harvest does not follow the moon',
  'tax.text':
    'Taxes on land depend on the harvest, and the harvest on the sun. So a solar year for taxes was used next to the lunar one. When the two drifted apart, the state had to reform, as the caliph al-Mu’tadid did in 895.',
  'tables.when': 'From the 9th century on',
  'tables.title': 'Astronomers write tables',
  'tables.text':
    'Whoever sees the crescent decides about the month. But astronomers need to count days exactly. Al-Khwarizmi and others calculate with months of 30 and 29 days in turn, and 11 longer years in 30.',
  'today.when': 'Today',
  'today.title': 'One calendar, several beginnings',
  'today.text':
    'Some countries wait until the crescent has been seen, others calculate in advance. So the same month can begin on different days. Rojan shows the months announced in Iran and marks calculated ones.',
  cycleTitle: 'Thirty years, eleven days',
  cycleText:
    'Twelve moons take 354 days and almost 9 hours. In 30 years, that adds up to 11 days. In the tables, 11 of 30 years therefore have 355 days. Which ones? There were several answers.',
  cycleLabel: 'Years of the cycle with their number of days',
  year: 'Lunar hijri year',
  khwarizmi: 'After al-Khwarizmi',
  other: 'Another way',
  verdict: 'In this table, the year {year} begins on {start} and has {days} days.',
  same: 'Both ways agree on its first day.',
  differs: 'In the other way, it begins a day apart.',
  calculated:
    'This is the calculated calendar of the astronomers. The announced one can differ by a day or two. Dates before 1582 are Julian.',
  seasonsTitle: 'Once around the seasons',
  seasonsText:
    'Because the lunar year is about eleven days shorter, each month comes earlier every year and wanders through all seasons in about 33 years. Everyone who grows old experiences Ramadan in summer and in winter.',
  seasonsLink: 'How the moon makes a month',
  sources:
    'History and the two tables follow Encyclopaedia Iranica; the doubts about dates before 632 follow Robert van Gent. The calculated years 1 to 1500 were compared with the civil Islamic calendar of the Unicode project.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  lead: 'Zwölf Monde sind ein Jahr, und nie kommt ein Monat hinzu. Damit ist der Hidschri-Kalender der einzige weit verbreitete, der allein dem Mond folgt. Wie kam es dazu?',
  wayTitle: 'Von Arabien bis heute',
  'before.when': 'Vor dem Islam',
  'before.title': 'Monate, die ihre Jahreszeit kannten',
  'before.text':
    'Namen wie Rabi (Frühling) und Ramadan (Hitze) erzählen vom Wetter. Sie sprechen dafür, dass man früher alle paar Jahre einen dreizehnten Monat einschob, damit die Monate in ihrer Jahreszeit blieben. Wie genau und durch wen das geschah, ist nicht sicher.',
  'farewell.when': '10 AH, 631/632',
  'farewell.title': 'Kein zusätzlicher Monat mehr',
  'farewell.text':
    'Der Koran (9:36–37) spricht von zwölf Monaten und lehnt es ab, die heiligen zu verschieben. Nach der Überlieferung endete das Einschieben spätestens mit der Abschiedswallfahrt des Propheten. Seitdem hat jedes Jahr zwölf Monde, rund 354 Tage. Ob in den zehn Jahren davor noch Monate eingeschoben wurden, ist in der Forschung umstritten; westliche Daten für diese Zeit sind deshalb unsicher.',
  'era.when': '16 bis 18 AH, 637 bis 639',
  'era.title': 'Ein Jahr eins für die Verwaltung',
  'era.text':
    'Ein großes Reich braucht eindeutige Daten. Unter Kalif Umar macht ein Rat die Auswanderung von Mekka nach Medina, die Hidschra, zum Beginn der Zählung. Die Auswanderung selbst war im Rabi I, das Jahr beginnt aber wie bisher mit Muharram. So ist der erste Tag der 15. oder 16. Juli 622. Einzelne Briefe tragen solche Daten schon aus früheren Jahren.',
  'papyrus.when': '22 AH, 643',
  'papyrus.title': 'Das Datum auf einer Quittung',
  'papyrus.text':
    'Eines der ältesten erhaltenen Dokumente mit einem Datum der neuen Zählung ist eine Quittung aus Ägypten auf Griechisch und Arabisch: Dschumada I des Jahres 22.',
  papyrusAlt: 'Brauner Papyrus mit mehreren Zeilen griechischer und arabischer Schrift',
  papyrusCaption: 'Papyrus PERF 558 aus Herakleopolis in Ägypten.',
  'tax.when': '9. Jahrhundert',
  'tax.title': 'Die Ernte folgt nicht dem Mond',
  'tax.text':
    'Steuern auf Land hängen an der Ernte und die Ernte an der Sonne. Darum gab es neben dem Mondjahr ein Sonnenjahr für die Steuern. Liefen beide auseinander, musste der Staat reformieren, wie es Kalif al-Mu’tadid 895 tat.',
  'tables.when': 'Ab dem 9. Jahrhundert',
  'tables.title': 'Astronomen schreiben Tabellen',
  'tables.text':
    'Über den Monat entscheidet, wer die Mondsichel sieht. Astronomen müssen Tage aber genau zählen können. Al-Chwarizmi und andere rechnen mit Monaten von abwechselnd 30 und 29 Tagen und 11 längeren Jahren in 30.',
  'today.when': 'Heute',
  'today.title': 'Ein Kalender, mehrere Anfänge',
  'today.text':
    'Manche Länder warten, bis die Sichel gesehen wurde, andere berechnen voraus. Darum kann derselbe Monat an verschiedenen Tagen beginnen. Rojan zeigt die im Iran verkündeten Monate und kennzeichnet berechnete.',
  cycleTitle: 'Dreißig Jahre, elf Tage',
  cycleText:
    'Zwölf Monde dauern 354 Tage und fast 9 Stunden. In 30 Jahren werden daraus 11 Tage. In den Tabellen haben deshalb 11 von 30 Jahren 355 Tage. Welche? Darauf gab es mehrere Antworten.',
  cycleLabel: 'Jahre des Zyklus mit der Zahl ihrer Tage',
  year: 'Mond-Hidschri-Jahr',
  khwarizmi: 'Nach al-Chwarizmi',
  other: 'Eine andere Art',
  verdict: 'In dieser Tabelle beginnt das Jahr {year} am {start} und hat {days} Tage.',
  same: 'Beide Arten nennen denselben ersten Tag.',
  differs: 'In der anderen Art beginnt es einen Tag versetzt.',
  calculated:
    'Das ist der berechnete Kalender der Astronomen. Der verkündete kann um ein oder zwei Tage abweichen. Daten vor 1582 sind julianisch.',
  seasonsTitle: 'Einmal durch alle Jahreszeiten',
  seasonsText:
    'Weil das Mondjahr rund elf Tage kürzer ist, kommt jeder Monat jedes Jahr früher und wandert in etwa 33 Jahren durch alle Jahreszeiten. Wer alt wird, erlebt den Ramadan im Sommer und im Winter.',
  seasonsLink: 'Wie der Mond einen Monat macht',
  sources:
    'Geschichte und beide Tabellen folgen der Encyclopaedia Iranica, die Zweifel an Daten vor 632 Robert van Gent. Die berechneten Jahre 1 bis 1500 wurden mit dem zivilen islamischen Kalender des Unicode-Projekts verglichen.',
};

const fa: Texts = {
  lead: 'دوازده ماه یک سال است و هرگز ماهی به آن افزوده نمی‌شود. از این رو هجری قمری تنها تقویم پرکاربردی است که فقط از ماه پیروی می‌کند. چرا چنین شد؟',
  wayTitle: 'از عربستان تا امروز',
  'before.when': 'پیش از اسلام',
  'before.title': 'ماه‌هایی که فصل خود را می‌شناختند',
  'before.text':
    'نام‌هایی مانند ربیع (بهار) و رمضان (گرما) از آب‌وهوا می‌گویند. این نشان می‌دهد که احتمالاً هر چند سال ماه سیزدهمی می‌افزودند تا ماه‌ها در فصل خود بمانند. چگونگی دقیق آن و این‌که چه کسی آن را انجام می‌داد روشن نیست.',
  'farewell.when': 'سال ۱۰ قمری، ۶۳۱ یا ۶۳۲ میلادی',
  'farewell.title': 'دیگر ماهی افزوده نمی‌شود',
  'farewell.text':
    'قرآن (۹:۳۶–۳۷) از دوازده ماه سخن می‌گوید و جابه‌جا کردن ماه‌های حرام را رد می‌کند. بنا بر روایت‌ها افزودن ماه حداکثر تا حجةالوداع پیامبر پایان یافت. از آن پس هر سال دوازده ماه و حدود ۳۵۴ روز دارد. پژوهشگران در این‌که در ده سال پیش از آن هنوز ماهی افزوده می‌شد هم‌نظر نیستند؛ پس تاریخ‌های میلادی آن دوره قطعی نیست.',
  'era.when': 'سال‌های ۱۶ تا ۱۸ قمری، ۶۳۷ تا ۶۳۹ میلادی',
  'era.title': 'سال یک برای اداره کشور',
  'era.text':
    'سرزمینی پهناور به تاریخ‌های روشن نیاز دارد. در زمان خلیفه عمر شورایی هجرت از مکه به مدینه را مبدأ قرار می‌دهد. خود هجرت در ربیع‌الاول بود، اما سال مانند گذشته با محرم آغاز می‌شود. پس نخستین روز ۱۵ یا ۱۶ ژوئیه ۶۲۲ است. برخی نامه‌ها از سال‌های پیش‌تر هم چنین تاریخی دارند.',
  'papyrus.when': 'سال ۲۲ قمری، ۶۴۳ میلادی',
  'papyrus.title': 'تاریخ روی یک رسید',
  'papyrus.text':
    'یکی از کهن‌ترین سندهای بازمانده با تاریخ تازه، رسیدی از مصر به یونانی و عربی است: جمادی‌الاول سال ۲۲.',
  papyrusAlt: 'پاپیروسی قهوه‌ای با چند سطر نوشته یونانی و عربی',
  papyrusCaption: 'پاپیروس PERF 558 از هراکلئوپولیس در مصر.',
  'tax.when': 'سده سوم قمری (نهم میلادی)',
  'tax.title': 'برداشت محصول از ماه پیروی نمی‌کند',
  'tax.text':
    'خراج زمین به برداشت محصول بسته است و محصول به خورشید. از این رو در کنار سال قمری سالی خورشیدی برای خراج به کار می‌رفت. هرگاه این دو از هم دور می‌شدند، حکومت باید اصلاحی می‌کرد، چنان‌که معتضد عباسی در ۸۹۵ میلادی کرد.',
  'tables.when': 'از سده سوم قمری',
  'tables.title': 'اخترشناسان جدول می‌نویسند',
  'tables.text':
    'درباره ماه، دیدن هلال تصمیم می‌گیرد. اما اخترشناسان باید روزها را دقیق بشمارند. خوارزمی و دیگران با ماه‌های یک‌درمیان ۳۰ و ۲۹ روزه و ۱۱ سال بلندتر در هر ۳۰ سال حساب می‌کنند.',
  'today.when': 'امروز',
  'today.title': 'یک تقویم و چند آغاز',
  'today.text':
    'برخی کشورها تا دیدن هلال صبر می‌کنند و برخی از پیش حساب می‌کنند. پس یک ماه می‌تواند در روزهای گوناگون آغاز شود. روژان ماه‌های اعلام‌شده در ایران را نشان می‌دهد و ماه‌های محاسبه‌شده را مشخص می‌کند.',
  cycleTitle: 'سی سال و یازده روز',
  cycleText:
    'دوازده ماه ۳۵۴ روز و نزدیک به ۹ ساعت طول می‌کشد. این در ۳۰ سال ۱۱ روز می‌شود. از این رو در جدول‌ها ۱۱ سال از ۳۰ سال ۳۵۵ روز دارد. کدام سال‌ها؟ چند پاسخ برای آن بود.',
  cycleLabel: 'سال‌های چرخه با شمار روزهایشان',
  year: 'سال هجری قمری',
  khwarizmi: 'به روش خوارزمی',
  other: 'روشی دیگر',
  verdict: 'در این جدول سال {year} در {start} آغاز می‌شود و {days} روز دارد.',
  same: 'هر دو روش یک روز را آغاز آن می‌دانند.',
  differs: 'در روش دیگر یک روز جابه‌جاست.',
  calculated:
    'این تقویم محاسبه‌شده اخترشناسان است. تقویم اعلام‌شده می‌تواند یک یا دو روز فرق داشته باشد. تاریخ‌های پیش از ۱۵۸۲ ژولینی‌اند.',
  seasonsTitle: 'یک دور در همه فصل‌ها',
  seasonsText:
    'چون سال قمری حدود یازده روز کوتاه‌تر است، هر ماه هر سال زودتر می‌آید و در حدود ۳۳ سال از همه فصل‌ها می‌گذرد. هر که عمر دراز کند، رمضان را هم در تابستان می‌بیند و هم در زمستان.',
  seasonsLink: 'ماه چگونه یک ماه می‌سازد',
  sources:
    'تاریخچه و هر دو جدول از دانشنامه ایرانیکا و تردید درباره تاریخ‌های پیش از ۶۳۲ از Robert van Gent گرفته شده است. سال‌های محاسبه‌شده ۱ تا ۱۵۰۰ با تقویم اسلامی مدنی پروژه یونیکد مقایسه شده‌اند.',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
