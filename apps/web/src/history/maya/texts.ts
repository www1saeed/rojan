import type { Locale } from '@rojan/localization';

const en = {
  lead: 'In Central America, people counted the days without knowing anything of Babylon or Iran. They had several calendars at once, which turn into each other like wheels.',
  wheelsTitle: 'Three rings, one day',
  wheelsText1:
    'The tzolk’in joins a number from 1 to 13 with one of 20 names. Both move on every day, so it takes 260 days until the same pair comes back. These are the two inner rings.',
  wheelsText2:
    'The haab is the outer ring: 18 months of 20 days and the short month Wayeb with 5, together 365 days. The first day of a month has the number 0.',
  bce: '{n} BCE',
  back: '{n} back',
  forward: '{n} on',
  end2012: '21 December 2012',
  tikal: 'Victory of Tikal',
  start: 'Start of the count',
  verdict: '{date} is the day {count}, {names}.',
  again:
    'The same names of day and month come together again after 18,980 days, on {date}. That is almost 52 years.',
  tikalText:
    'On this day, king Jasaw Chan K’awiil of Tikal defeated his rival from Calakmul. The date is carved in a wooden lintel.',
  countTitle: 'The Long Count',
  countText:
    'For history, 52 years are not enough. So the Maya also counted the days since a mythical beginning. The units grow by twenty, except the tun: it has 18 winal, and so with 360 days almost a year.',
  days: '{n} days',
  oneDay: '1 day',
  numerals: 'A dot is one, a bar is five, and the shell stands for zero.',
  yearTitle: 'A year without leap days',
  year1:
    'The haab has no leap day. So it slips through the seasons, by one day in about four years.',
  year2:
    'This is familiar in Iran: the old calendar with the era of Yazdegerd also has 365 days, of 12 months with 30 days and 5 additional ones. The Maya came to theirs independently.',
  yearLink: 'To the Iranian calendars',
  codexAlt: 'Painted page of a folded book with figures, signs, dots and bars',
  codexCaption:
    'Page 9 of the Dresden Codex, a Maya book from about the 13th century, with numbers of dots and bars.',
  endTitle: '2012 was not the end',
  end1: 'On 21 December 2012, the 13th bak’tun was complete. The count went on the next day, as an odometer does after a round number.',
  end2: 'Some inscriptions even name 19 more units above the bak’tun. They go much further than the age of the universe. The tzolk’in is still used in some Maya communities, for example to choose the day of a ceremony.',
  linkTitle: 'How we know the day',
  link1:
    'When the Spaniards came, the Long Count was no longer used. Researchers had to connect it with our calendar, from early colonial texts, astronomy and, since 2013, a precise radiocarbon dating of the lintel from Tikal.',
  link2:
    'Rojan uses the most common connection, named after Goodman, Martínez and Thompson. Some researchers count from two days later; then all dates move by two days.',
  sources:
    'Structure and names follow Simon Martin, the connection with our calendar Kennett and others. Both name an example that the calculation was checked with. Dates are Gregorian, also before 1582.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  lead: 'In Mittelamerika zählten Menschen die Tage, ohne von Babylon oder dem Iran zu wissen. Sie hatten mehrere Kalender zugleich, die wie Räder ineinandergreifen.',
  wheelsTitle: 'Drei Ringe, ein Tag',
  wheelsText1:
    'Der Tzolk’in verbindet eine Zahl von 1 bis 13 mit einem von 20 Namen. Beide rücken jeden Tag weiter, darum dauert es 260 Tage, bis dasselbe Paar wiederkommt. Das sind die beiden inneren Ringe.',
  wheelsText2:
    'Der Haab ist der äußere Ring: 18 Monate mit 20 Tagen und der kurze Monat Wayeb mit 5, zusammen 365 Tage. Der erste Tag eines Monats trägt die Zahl 0.',
  bce: '{n} v. Chr.',
  back: '{n} zurück',
  forward: '{n} vor',
  end2012: '21. Dezember 2012',
  tikal: 'Sieg von Tikal',
  start: 'Beginn der Zählung',
  verdict: '{date} ist der Tag {count}, {names}.',
  again:
    'Dieselben Namen von Tag und Monat treffen nach 18.980 Tagen wieder zusammen, am {date}. Das sind fast 52 Jahre.',
  tikalText:
    'An diesem Tag besiegte König Jasaw Chan K’awiil von Tikal seinen Rivalen aus Calakmul. Das Datum ist in einen hölzernen Türsturz geschnitzt.',
  countTitle: 'Die Lange Zählung',
  countText:
    'Für die Geschichte reichen 52 Jahre nicht. Darum zählten die Maya auch die Tage seit einem mythischen Anfang. Die Einheiten wachsen mit der Zwanzig, nur das Tun nicht: Es hat 18 Winal und damit 360 Tage, fast ein Jahr.',
  days: '{n} Tage',
  oneDay: '1 Tag',
  numerals: 'Ein Punkt ist eins, ein Balken fünf, und die Muschel steht für null.',
  yearTitle: 'Ein Jahr ohne Schalttag',
  year1:
    'Der Haab kennt keinen Schalttag. So rutscht er durch die Jahreszeiten, in etwa vier Jahren um einen Tag.',
  year2:
    'Das ist im Iran vertraut: Auch der alte Kalender mit der Ära Yazdegerds hat 365 Tage, aus 12 Monaten mit 30 Tagen und 5 zusätzlichen. Die Maya kamen unabhängig davon auf ihr Jahr.',
  yearLink: 'Zu den Kalendern Irans',
  codexAlt: 'Bemalte Seite eines Faltbuchs mit Figuren, Zeichen, Punkten und Balken',
  codexCaption:
    'Seite 9 des Dresdner Kodex, eines Maya-Buchs etwa aus dem 13. Jahrhundert, mit Zahlen aus Punkten und Balken.',
  endTitle: '2012 war nicht das Ende',
  end1: 'Am 21. Dezember 2012 war das 13. Bak’tun voll. Am nächsten Tag ging die Zählung weiter, wie ein Kilometerzähler nach einer runden Zahl.',
  end2: 'Manche Inschriften nennen sogar 19 weitere Einheiten über dem Bak’tun. Sie reichen viel weiter als das Alter des Universums. Der Tzolk’in wird in einigen Maya-Gemeinden bis heute benutzt, etwa um den Tag einer Zeremonie zu wählen.',
  linkTitle: 'Woher wir den Tag kennen',
  link1:
    'Als die Spanier kamen, war die Lange Zählung nicht mehr in Gebrauch. Forschende mussten sie erst mit unserem Kalender verbinden: über frühe Texte der Kolonialzeit, Astronomie und seit 2013 eine genaue Radiokarbon-Datierung des Türsturzes aus Tikal.',
  link2:
    'Rojan benutzt die üblichste Verbindung, benannt nach Goodman, Martínez und Thompson. Manche Forschende zählen zwei Tage später; dann verschieben sich alle Daten um zwei Tage.',
  sources:
    'Aufbau und Namen folgen Simon Martin, die Verbindung mit unserem Kalender Kennett und anderen. Beide nennen ein Beispiel, mit dem die Rechnung geprüft wurde. Daten sind gregorianisch, auch vor 1582.',
};

const fa: Texts = {
  lead: 'در آمریکای مرکزی مردمانی روزها را می‌شمردند، بی‌آن‌که از بابل یا ایران خبری داشته باشند. آنان هم‌زمان چند تقویم داشتند که مانند چرخ‌دنده در هم می‌چرخند.',
  wheelsTitle: 'سه حلقه و یک روز',
  wheelsText1:
    'تزولکین عددی از ۱ تا ۱۳ را با یکی از ۲۰ نام پیوند می‌دهد. هر دو هر روز پیش می‌روند؛ پس ۲۶۰ روز طول می‌کشد تا همان جفت بازگردد. این‌ها دو حلقه درونی‌اند.',
  wheelsText2:
    'هاب حلقه بیرونی است: ۱۸ ماه ۲۰ روزه و ماه کوتاه وایب با ۵ روز، روی هم ۳۶۵ روز. نخستین روز هر ماه شماره ۰ دارد.',
  bce: '{n} پیش از میلاد',
  back: '{n} روز عقب',
  forward: '{n} روز جلو',
  end2012: '۲۱ دسامبر ۲۰۱۲',
  tikal: 'پیروزی تیکال',
  start: 'آغاز شمارش',
  verdict: '{date} روز {count} و {names} است.',
  again:
    'همین نام‌های روز و ماه پس از ۱۸٬۹۸۰ روز، در {date}، دوباره به هم می‌رسند. این نزدیک به ۵۲ سال است.',
  tikalText:
    'در این روز خاساو چان کاویل، شاه تیکال، رقیب خود از کالاکمول را شکست داد. این تاریخ بر نعل درگاهی چوبی کنده شده است.',
  countTitle: 'شمارش بلند',
  countText:
    'برای تاریخ‌نگاری ۵۲ سال کافی نیست. از این رو مایاها روزهای گذشته از آغازی اسطوره‌ای را هم می‌شمردند. هر یکا بیست برابر یکای پیشین است، جز تون که ۱۸ وینال و در نتیجه ۳۶۰ روز دارد، یعنی نزدیک به یک سال.',
  days: '{n} روز',
  oneDay: '۱ روز',
  numerals: 'نقطه یک است، خط پنج و صدف نشانه صفر.',
  yearTitle: 'سالی بدون کبیسه',
  year1: 'هاب روز کبیسه ندارد. پس در فصل‌ها جابه‌جا می‌شود، هر چهار سال حدود یک روز.',
  year2:
    'این در ایران آشناست: تقویم کهن با مبدأ یزدگردی هم ۳۶۵ روز دارد، ۱۲ ماه ۳۰ روزه و ۵ روز افزوده. مایاها جداگانه به سال خود رسیدند.',
  yearLink: 'به تقویم‌های ایران',
  codexAlt: 'صفحه نقاشی‌شده کتابی تاشو با پیکره‌ها، نشانه‌ها، نقطه‌ها و خط‌ها',
  codexCaption:
    'صفحه ۹ دست‌نوشته درسدن، کتابی از مایاها از حدود سده سیزدهم میلادی، با عددهایی از نقطه و خط.',
  endTitle: '۲۰۱۲ پایان نبود',
  end1: 'در ۲۱ دسامبر ۲۰۱۲ سیزدهمین باکتون کامل شد. شمارش روز بعد ادامه یافت، مانند کیلومترشماری که از عددی گرد می‌گذرد.',
  end2: 'برخی سنگ‌نوشته‌ها حتی ۱۹ یکای دیگر بالاتر از باکتون نام می‌برند که از عمر جهان بسیار فراتر می‌رود. تزولکین هنوز در برخی جوامع مایا به کار می‌رود، برای نمونه برای انتخاب روز یک آیین.',
  linkTitle: 'از کجا روز را می‌دانیم',
  link1:
    'هنگام آمدن اسپانیایی‌ها شمارش بلند دیگر به کار نمی‌رفت. پژوهشگران باید آن را با تقویم ما پیوند می‌دادند: به کمک متن‌های آغاز دوره استعمار، اخترشناسی و از ۲۰۱۳ سال‌یابی دقیق نعل درگاه تیکال با کربن ۱۴.',
  link2:
    'روژان رایج‌ترین پیوند را به کار می‌برد که به نام گودمن، مارتینس و تامپسون است. برخی پژوهشگران از دو روز دیرتر می‌شمارند؛ آن‌گاه همه تاریخ‌ها دو روز جابه‌جا می‌شوند.',
  sources:
    'ساختار و نام‌ها از Simon Martin و پیوند با تقویم ما از Kennett و همکاران است. هر دو نمونه‌ای آورده‌اند که محاسبه با آن سنجیده شد. تاریخ‌ها میلادی گریگوری‌اند، حتی پیش از ۱۵۸۲.',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
