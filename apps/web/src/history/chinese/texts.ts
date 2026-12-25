import type { Locale } from '@rojan/localization';

const en = {
  lead: 'The Hijri calendar follows only the moon, the Iranian one only the sun. The Chinese calendar follows both. For that, it needs a whole extra month every two to three years.',
  monthsTitle: 'Months of the moon, years of the sun',
  monthsText:
    'A month begins on the day of the new moon, as it is calculated for the time in China. Twelve such months are about 354 days, so eleven days are missing to a solar year. In the Hijri calendar, the months therefore wander through all seasons. Here, they are held back.',
  leapText:
    'The rule: the winter solstice always lies in the eleventh month. If there are thirteen months from one solstice to the next, the first of them in which the sun does not enter a new sign of the zodiac gets no number of its own. It is the leap month and repeats the number of the one before.',
  year: 'Gregorian year in which the Chinese year begins',
  above: 'Above: the days on which the sun enters a new sign',
  below: 'Below: the months from new moon to new moon; the leap month is marked',
  sunMarks: 'The suns are the days on which the sun enters a new sign.',
  verdict: '{year}, year of the {animal}: it begins on {start} and has {days} days.',
  hasLeap: 'There is a leap month after month {n}.',
  noLeap: 'It has twelve months and no leap month.',
  year2033:
    'The year 2033 was a trap: until the early 1990s, printed calendars had its leap month in the wrong place. Around that winter, several months have no new sign, but only the one after month 11 is a leap month.',
  newYearTitle: 'The other new year',
  newYearText:
    'The Chinese new year is mostly the second new moon after the winter solstice. It always lies between 21 January and 21 February, and from year to year it jumps, eleven days back or about 19 days forward. Nowruz stays in its place.',
  early: '21 Jan',
  late: '21 Feb',
  nowruz: 'Nowruz',
  longYear: 'Year with 13 months',
  shortYear: 'Year with 12 months',
  chartLabel: 'Chinese new years around the chosen year; all are before Nowruz',
  newYear: 'New year',
  before: 'Days before Nowruz',
  leapMonth: 'Leap month',
  after: 'after month {n}',
  distance: 'In {year}, the Chinese new year is on {start}, {n} days before Nowruz.',
  animalsTitle: 'The same twelve animals',
  animalsText:
    'With the Mongols, the cycle of twelve animals came to Iran in the 13th century. There it was joined to the calendars that were already in use; the original Chinese-Uighur form was never adopted. In Persian, two of the animals became others.',
  animalsYear:
    'In China, the year of the {animal} begins on {start}, in Iran with Nowruz on {nowruz}. In between, the two have different animals.',
  mouse: 'Rat',
  ox: 'Ox',
  tiger: 'Tiger',
  hare: 'Rabbit',
  dragon: 'Dragon',
  snake: 'Snake',
  horse: 'Horse',
  sheep: 'Goat',
  monkey: 'Monkey',
  rooster: 'Rooster',
  dog: 'Dog',
  pig: 'Pig',
  'tiger.iran': 'in Iran: palang, leopard',
  'dragon.iran': 'in Iran: nahang, whale',
  'sheep.iran': '',
  'rooster.iran': '',
  pastTitle: 'From oracle bones to today',
  past1:
    'Inscriptions on oracle bones show that a Chinese calendar already existed in the 13th century BCE. In a reform of 104 BCE, the rule about the month without a new sign was introduced.',
  past2:
    'From 619 on, the true moon counted, not an average one. The calendar of Guo Shoujing from 1280 was inspired by Muslim astronomers. It was made about twenty years after the observatory of Maragha, in the same Mongol world. In 1645, Jesuits introduced the true position of the sun.',
  past3:
    'Since 1912, the Gregorian calendar is official in China. The old one still decides about the new year and other festivals.',
  clockAlt: 'Drawing of a tower with wheels, water tanks and an armillary sphere on top',
  clockCaption:
    'Water clock with a celestial sphere, from the book of the astronomer Su Song, 11th century.',
  sources:
    'New years, months and leap months from 1901 to 2100 were compared with the tables of the Hong Kong Observatory. Of 2461 months, five differed from our own calculation, because the new moon or the sun was only minutes from midnight. In these cases, the tables count. The rules and the history follow Helmer Aslaksen, the cycle of animals in Iran Encyclopaedia Iranica.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  lead: 'Der Hidschri-Kalender folgt nur dem Mond, der iranische nur der Sonne. Der chinesische folgt beiden. Dafür braucht er alle zwei bis drei Jahre einen ganzen zusätzlichen Monat.',
  monthsTitle: 'Monate vom Mond, Jahre von der Sonne',
  monthsText:
    'Ein Monat beginnt am Tag des Neumonds, berechnet für die Zeit in China. Zwölf solche Monate haben rund 354 Tage, zum Sonnenjahr fehlen also elf Tage. Im Hidschri-Kalender wandern die Monate deshalb durch alle Jahreszeiten. Hier werden sie festgehalten.',
  leapText:
    'Die Regel: Die Wintersonnenwende liegt immer im elften Monat. Liegen von einer Sonnenwende zur nächsten dreizehn Monate, dann bekommt der erste, in dem die Sonne in kein neues Tierkreiszeichen tritt, keine eigene Nummer. Er ist der Schaltmonat und wiederholt die Nummer des vorigen.',
  year: 'Gregorianisches Jahr, in dem das chinesische beginnt',
  above: 'Oben: die Tage, an denen die Sonne in ein neues Zeichen tritt',
  below: 'Unten: die Monate von Neumond zu Neumond; der Schaltmonat ist hervorgehoben',
  sunMarks: 'Die Sonnen sind die Tage, an denen die Sonne in ein neues Zeichen tritt.',
  verdict: '{year}, chinesisches Tier: {animal}. Das Jahr beginnt am {start} und hat {days} Tage.',
  hasLeap: 'Nach dem Monat {n} gibt es einen Schaltmonat.',
  noLeap: 'Es hat zwölf Monate und keinen Schaltmonat.',
  year2033:
    'Das Jahr 2033 war eine Falle: Bis Anfang der 1990er-Jahre stand der Schaltmonat in gedruckten Kalendern an der falschen Stelle. Rund um diesen Winter haben mehrere Monate kein neues Zeichen, aber nur der nach dem Monat 11 ist ein Schaltmonat.',
  newYearTitle: 'Das andere Neujahr',
  newYearText:
    'Das chinesische Neujahr ist meist der zweite Neumond nach der Wintersonnenwende. Es liegt immer zwischen dem 21. Januar und dem 21. Februar und springt von Jahr zu Jahr, elf Tage zurück oder rund 19 Tage vor. Nouruz bleibt an seinem Platz.',
  early: '21. Jan.',
  late: '21. Feb.',
  nowruz: 'Nouruz',
  longYear: 'Jahr mit 13 Monaten',
  shortYear: 'Jahr mit 12 Monaten',
  chartLabel: 'Chinesische Neujahrstage um das gewählte Jahr; alle liegen vor Nouruz',
  newYear: 'Neujahr',
  before: 'Tage vor Nouruz',
  leapMonth: 'Schaltmonat',
  after: 'nach Monat {n}',
  distance: '{year} ist das chinesische Neujahr am {start}, {n} Tage vor Nouruz.',
  animalsTitle: 'Dieselben zwölf Tiere',
  animalsText:
    'Mit den Mongolen kam der Kreis der zwölf Tiere im 13. Jahrhundert in den Iran. Dort verband man ihn mit den Kalendern, die schon in Gebrauch waren; die ursprüngliche chinesisch-uigurische Form wurde nie übernommen. Zwei der Tiere wurden auf Persisch zu anderen.',
  animalsYear:
    'Das Tier „{animal}“ beginnt in China am {start}, im Iran mit Nouruz am {nowruz}. Dazwischen haben beide verschiedene Tiere.',
  mouse: 'Ratte',
  ox: 'Büffel',
  tiger: 'Tiger',
  hare: 'Hase',
  dragon: 'Drache',
  snake: 'Schlange',
  horse: 'Pferd',
  sheep: 'Ziege',
  monkey: 'Affe',
  rooster: 'Hahn',
  dog: 'Hund',
  pig: 'Schwein',
  'tiger.iran': 'im Iran: Palang, Leopard',
  'dragon.iran': 'im Iran: Nahang, Wal',
  'sheep.iran': '',
  'rooster.iran': '',
  pastTitle: 'Von Orakelknochen bis heute',
  past1:
    'Inschriften auf Orakelknochen zeigen, dass es schon im 13. Jahrhundert v. Chr. einen chinesischen Kalender gab. Mit einer Reform von 104 v. Chr. kam die Regel vom Monat ohne neues Zeichen.',
  past2:
    'Ab 619 zählte der wahre Mond, nicht mehr ein mittlerer. Der Kalender des Guo Shoujing von 1280 war von muslimischen Astronomen angeregt. Er entstand rund zwanzig Jahre nach dem Observatorium von Maragha, in derselben mongolischen Welt. 1645 führten Jesuiten den wahren Stand der Sonne ein.',
  past3:
    'Seit 1912 ist in China der gregorianische Kalender amtlich. Der alte bestimmt weiterhin Neujahr und andere Feste.',
  clockAlt:
    'Zeichnung eines Turms mit Rädern, Wasserbehältern und einer Armillarsphäre auf dem Dach',
  clockCaption: 'Wasseruhr mit Himmelskugel aus dem Buch des Astronomen Su Song, 11. Jahrhundert.',
  sources:
    'Neujahrstage, Monate und Schaltmonate von 1901 bis 2100 wurden mit den Tafeln des Hong Kong Observatory verglichen. Von 2461 Monaten wichen fünf von der eigenen Rechnung ab, weil der Neumond oder die Sonne nur Minuten von Mitternacht entfernt war. Dort gelten die Tafeln. Regeln und Geschichte folgen Helmer Aslaksen, der Tierkreis im Iran der Encyclopaedia Iranica.',
};

const fa: Texts = {
  lead: 'تقویم هجری قمری تنها از ماه پیروی می‌کند و تقویم ایرانی تنها از خورشید. تقویم چینی از هر دو پیروی می‌کند و برای این کار هر دو سه سال یک ماه کامل اضافه لازم دارد.',
  monthsTitle: 'ماه‌ها از ماه، سال‌ها از خورشید',
  monthsText:
    'هر ماه در روز ماه نو آغاز می‌شود که برای ساعت چین حساب می‌شود. دوازده ماه چنین حدود ۳۵۴ روز است و تا سال خورشیدی یازده روز کم دارد. در تقویم هجری قمری ماه‌ها به همین دلیل در همه فصل‌ها می‌گردند، اما این‌جا نگه داشته می‌شوند.',
  leapText:
    'قاعده این است: انقلاب زمستانی همیشه در ماه یازدهم است. اگر از یک انقلاب زمستانی تا بعدی سیزده ماه باشد، نخستین ماهی که خورشید در آن به برج تازه‌ای نمی‌رود شماره‌ای از خود ندارد. این ماه کبیسه است و شماره ماه پیش را تکرار می‌کند.',
  year: 'سال میلادی که سال چینی در آن آغاز می‌شود',
  above: 'بالا: روزهایی که خورشید به برج تازه‌ای می‌رود',
  below: 'پایین: ماه‌ها از ماه نو تا ماه نو؛ ماه کبیسه پررنگ است',
  sunMarks: 'خورشیدها روزهایی هستند که خورشید به برج تازه‌ای می‌رود.',
  verdict: 'سال {year}، سال {animal} در چین: در {start} آغاز می‌شود و {days} روز دارد.',
  hasLeap: 'پس از ماه {n} یک ماه کبیسه می‌آید.',
  noLeap: 'دوازده ماه دارد و ماه کبیسه ندارد.',
  year2033:
    'سال ۲۰۳۳ یک دام بود: تا آغاز دهه ۱۹۹۰ ماه کبیسه آن در تقویم‌های چاپی در جای نادرست بود. پیرامون این زمستان چند ماه برج تازه‌ای ندارند، اما تنها ماه پس از ماه ۱۱ کبیسه است.',
  newYearTitle: 'آن نوروز دیگر',
  newYearText:
    'سال نو چینی بیشتر دومین ماه نو پس از انقلاب زمستانی است. همیشه میان ۲۱ ژانویه و ۲۱ فوریه است و هر سال می‌پرد: یازده روز به عقب یا حدود ۱۹ روز به جلو. نوروز سر جای خود می‌ماند.',
  early: '۲۱ ژانویه',
  late: '۲۱ فوریه',
  nowruz: 'نوروز',
  longYear: 'سال ۱۳ماهه',
  shortYear: 'سال ۱۲ماهه',
  chartLabel: 'سال نوهای چینی پیرامون سال انتخاب‌شده؛ همه پیش از نوروزند',
  newYear: 'سال نو',
  before: 'روز تا نوروز',
  leapMonth: 'ماه کبیسه',
  after: 'پس از ماه {n}',
  distance: 'در سال {year} سال نو چینی در {start} است، {n} روز پیش از نوروز.',
  animalsTitle: 'همان دوازده جانور',
  animalsText:
    'چرخه دوازده جانور در سده هفتم قمری با مغولان به ایران آمد. در ایران آن را با تقویم‌های رایج پیوند دادند و شکل اصلی چینی و اویغوری آن هرگز به کار نرفت. چند جانور در فارسی نام دیگری گرفتند.',
  animalsYear:
    'سال {animal} در چین در {start} آغاز می‌شود و در ایران با نوروز در {nowruz}. در این میان جانور سال در دو تقویم یکی نیست.',
  mouse: 'موش',
  ox: 'گاو',
  tiger: 'ببر',
  hare: 'خرگوش',
  dragon: 'اژدها',
  snake: 'مار',
  horse: 'اسب',
  sheep: 'بز',
  monkey: 'میمون',
  rooster: 'خروس',
  dog: 'سگ',
  pig: 'خوک',
  'tiger.iran': 'در ایران: پلنگ',
  'dragon.iran': 'در ایران: نهنگ',
  'sheep.iran': 'در ایران: گوسفند',
  'rooster.iran': 'در ایران: مرغ',
  pastTitle: 'از استخوان‌های پیشگویی تا امروز',
  past1:
    'نوشته‌های روی استخوان‌های پیشگویی نشان می‌دهند که تقویم چینی در سده سیزدهم پیش از میلاد وجود داشته است. در اصلاح سال ۱۰۴ پیش از میلاد قاعده ماهِ بی‌برج تازه پدید آمد.',
  past2:
    'از سال ۶۱۹ میلادی ماه حقیقی ملاک شد، نه ماه میانگین. تقویم گوئو شوجینگ در ۱۲۸۰ از اخترشناسان مسلمان الهام گرفته بود و حدود بیست سال پس از رصدخانه مراغه، در همان جهان مغولی، پدید آمد. در ۱۶۴۵ یسوعیان جای حقیقی خورشید را وارد محاسبه کردند.',
  past3:
    'از ۱۹۱۲ تقویم رسمی چین میلادی است، اما سال نو و جشن‌های دیگر هنوز از تقویم کهن تعیین می‌شوند.',
  clockAlt: 'نقشه برجی با چرخ‌ها، مخزن‌های آب و کره‌ای حلقه‌ای بر بام',
  clockCaption: 'ساعت آبی با کره آسمان از کتاب سو سونگ، اخترشناس سده یازدهم میلادی.',
  sources:
    'سال نوها، ماه‌ها و ماه‌های کبیسه از ۱۹۰۱ تا ۲۱۰۰ با جدول‌های رصدخانه هنگ‌کنگ مقایسه شده‌اند. از ۲۴۶۱ ماه، پنج ماه با محاسبه ما فرق داشت، چون ماه نو یا خورشید تنها چند دقیقه با نیمه‌شب فاصله داشت. در آن‌ها جدول‌ها ملاک‌اند. قاعده‌ها و تاریخچه از Helmer Aslaksen و چرخه جانوران در ایران از دانشنامه ایرانیکا گرفته شده است.',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
