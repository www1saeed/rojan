import type { Locale } from '@rojan/localization';

const en = {
  lead: 'In the course of a year, the sun wanders once around the sky, past always the same stars. Twelve signs divide this way, and for the solar calendar they once were the names of the months.',
  skyTitle: 'Where is the sun?',
  skyText:
    'By day, the stars behind the sun cannot be seen. Here they can. Move the sky or the day, and then try another age.',
  above: 'Above: the signs, twelve equal parts of 30° from the spring equinox on',
  below: 'Below: the constellations, with their stars and today’s boundaries',
  day: 'Day of the year',
  epoch: 'Age',
  bce: '{n} BCE',
  nowruz: 'At Nowruz',
  today: 'Today',
  then: '2100 years ago',
  now: 'In our time',
  verdict:
    '{day}: the sun is in the sign {sign}. Behind it are the stars of the constellation {stars}.',
  verdictThen:
    '{day}, around the year {epoch}: the sun is in the sign {sign}. Behind it are the stars of the constellation {stars}.',
  monthsTitle: 'Why Hamal and Farvardin belong together',
  monthsText:
    'Nowruz is the moment when the sun crosses the spring equinox. There, by definition, the sign of Aries begins, in Persian Hamal. So every solar month begins about when the sun enters the next sign.',
  month: 'Month',
  sign: 'Sign',
  enters: 'Sun enters in {year}',
  monthsNote:
    'From 1911 to 1925, the months in Iran officially had the names of the signs, and in Afghanistan they have them to this day. The dates do not fit to the day, because the months have whole days, but the sun needs between 29 and 32 days for a sign.',
  leoAlt: 'Painting of a lion with the sun on its back, and three small figures below',
  leoCaption:
    'Leo, with the sun as his ruler, in the Kitab al-Bulhan, a book from the 14th or 15th century.',
  shiftTitle: 'Why signs and stars no longer agree',
  shiftText:
    'The axis of the earth turns slowly like that of a spinning top, once in about 26,000 years. So the spring equinox wanders through the stars, by one degree in about 72 years. When the signs got their names in antiquity, each lay roughly at the constellation of the same name. Since then they have moved apart by almost a whole sign. The calendar follows the signs, that is, the seasons. That is why Nowruz stays in spring.',
  starsText:
    'The constellations have never been equally wide. Since their boundaries were fixed around 1930, the sun also passes through a thirteenth one, Ophiuchus. It is not a sign.',
  stars: 'Constellation',
  days: 'Days',
  ari: 'Aries',
  tau: 'Taurus',
  gem: 'Gemini',
  cnc: 'Cancer',
  leo: 'Leo',
  vir: 'Virgo',
  lib: 'Libra',
  sco: 'Scorpius',
  oph: 'Ophiuchus',
  sgr: 'Sagittarius',
  cap: 'Capricornus',
  aqr: 'Aquarius',
  psc: 'Pisces',
  sources:
    'The position of the sun and the slow movement of the equinox are calculated after Jean Meeus, Astronomical Algorithms. The lines between the stars are a common way to draw the figures, not an official one. The own movement of the stars is left out. This chapter is about astronomy and calendars, not about horoscopes.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  lead: 'Im Lauf eines Jahres wandert die Sonne einmal um den Himmel, immer an denselben Sternen vorbei. Zwölf Zeichen teilen diesen Weg, und im Sonnenkalender waren sie einst die Namen der Monate.',
  skyTitle: 'Wo steht die Sonne?',
  skyText:
    'Am Tag sieht man die Sterne hinter der Sonne nicht. Hier schon. Verschiebe den Himmel oder den Tag, und probiere dann ein anderes Zeitalter.',
  above: 'Oben: die Tierkreiszeichen, zwölf gleiche Teile von 30° ab dem Frühlingspunkt',
  below: 'Unten: die Sternbilder mit ihren Sternen und den heutigen Grenzen',
  day: 'Tag im Jahr',
  epoch: 'Zeitalter',
  bce: '{n} v. Chr.',
  nowruz: 'An Nouruz',
  today: 'Heute',
  then: 'Vor 2100 Jahren',
  now: 'In unserer Zeit',
  verdict:
    '{day}: Die Sonne steht im Zeichen {sign}. Hinter ihr liegen die Sterne des Sternbilds {stars}.',
  verdictThen:
    '{day}, um das Jahr {epoch}: Die Sonne steht im Zeichen {sign}. Hinter ihr liegen die Sterne des Sternbilds {stars}.',
  monthsTitle: 'Warum Hamal und Farwardin zusammengehören',
  monthsText:
    'Nouruz ist der Moment, in dem die Sonne den Frühlingspunkt überquert. Dort beginnt nach Definition das Zeichen Widder, auf Persisch Hamal. Darum beginnt jeder Sonnenmonat ungefähr dann, wenn die Sonne ins nächste Zeichen tritt.',
  month: 'Monat',
  sign: 'Zeichen',
  enters: 'Sonne tritt ein, {year}',
  monthsNote:
    'Von 1911 bis 1925 hießen die Monate im Iran amtlich nach den Zeichen, und in Afghanistan heißen sie bis heute so. Auf den Tag genau passt es nicht, denn Monate haben ganze Tage, die Sonne braucht aber zwischen 29 und 32 Tagen für ein Zeichen.',
  leoAlt: 'Gemälde eines Löwen mit der Sonne auf dem Rücken, darunter drei kleine Figuren',
  leoCaption:
    'Der Löwe mit der Sonne als seiner Herrscherin im Kitab al-Bulhan, einem Buch aus dem 14. oder 15. Jahrhundert.',
  shiftTitle: 'Warum Zeichen und Sterne nicht mehr zusammenpassen',
  shiftText:
    'Die Erdachse dreht sich langsam wie die eines Kreisels, einmal in rund 26.000 Jahren. Dadurch wandert der Frühlingspunkt durch die Sterne, um ein Grad in etwa 72 Jahren. Als die Zeichen in der Antike ihre Namen bekamen, lag jedes ungefähr beim gleichnamigen Sternbild. Seitdem sind sie fast um ein ganzes Zeichen auseinandergerückt. Der Kalender folgt den Zeichen, also den Jahreszeiten. Deshalb bleibt Nouruz im Frühling.',
  starsText:
    'Die Sternbilder waren nie gleich breit. Seit ihre Grenzen um 1930 festgelegt wurden, zieht die Sonne auch durch ein dreizehntes, den Schlangenträger. Ein Tierkreiszeichen ist er nicht.',
  stars: 'Sternbild',
  days: 'Tage',
  ari: 'Widder',
  tau: 'Stier',
  gem: 'Zwillinge',
  cnc: 'Krebs',
  leo: 'Löwe',
  vir: 'Jungfrau',
  lib: 'Waage',
  sco: 'Skorpion',
  oph: 'Schlangenträger',
  sgr: 'Schütze',
  cap: 'Steinbock',
  aqr: 'Wassermann',
  psc: 'Fische',
  sources:
    'Der Stand der Sonne und die langsame Wanderung des Frühlingspunkts sind nach Jean Meeus, Astronomical Algorithms, berechnet. Die Linien zwischen den Sternen sind eine übliche Art, die Figuren zu zeichnen, keine amtliche. Die Eigenbewegung der Sterne ist weggelassen. Dieses Kapitel handelt von Astronomie und Kalendern, nicht von Horoskopen.',
};

const fa: Texts = {
  lead: 'خورشید در یک سال یک بار آسمان را دور می‌زند و همیشه از برابر همان ستاره‌ها می‌گذرد. دوازده برج این راه را بخش می‌کنند و روزگاری نام ماه‌های تقویم خورشیدی بودند.',
  skyTitle: 'خورشید کجاست؟',
  skyText:
    'روزها ستاره‌های پشت خورشید دیده نمی‌شوند، اما این‌جا دیده می‌شوند. آسمان یا روز را جابه‌جا کنید و سپس روزگار دیگری را بیازمایید.',
  above: 'بالا: برج‌ها، دوازده بخش برابر ۳۰ درجه‌ای از نقطه اعتدال بهاری',
  below: 'پایین: صورت‌های فلکی با ستاره‌ها و مرزهای امروزی‌شان',
  day: 'روز سال',
  epoch: 'روزگار',
  bce: '{n} پیش از میلاد',
  nowruz: 'در نوروز',
  today: 'امروز',
  then: '۲۱۰۰ سال پیش',
  now: 'در زمان ما',
  verdict: '{day}: خورشید در برج {sign} است. پشت آن ستاره‌های صورت فلکی {stars} هستند.',
  verdictThen:
    '{day}، حدود سال {epoch}: خورشید در برج {sign} است. پشت آن ستاره‌های صورت فلکی {stars} هستند.',
  monthsTitle: 'چرا حمل و فروردین با هم‌اند',
  monthsText:
    'نوروز لحظه‌ای است که خورشید از نقطه اعتدال بهاری می‌گذرد. برج حمل بنا به تعریف از همان نقطه آغاز می‌شود. پس هر ماه خورشیدی کمابیش هنگامی آغاز می‌شود که خورشید به برج بعدی می‌رود.',
  month: 'ماه',
  sign: 'برج',
  enters: 'ورود خورشید در {year}',
  monthsNote:
    'از ۱۲۹۰ تا ۱۳۰۴ ماه‌ها در ایران رسماً نام برج‌ها را داشتند و در افغانستان هنوز هم دارند. تاریخ‌ها روز به روز یکی نیستند، چون ماه‌ها روزهای کامل دارند، ولی خورشید هر برج را در ۲۹ تا ۳۲ روز می‌پیماید.',
  leoAlt: 'نگاره‌ای از شیری با خورشید بر پشتش و سه پیکره کوچک در زیر آن',
  leoCaption: 'برج اسد با خورشید، فرمانروای آن، در کتاب البلهان از سده چهاردهم یا پانزدهم میلادی.',
  shiftTitle: 'چرا برج‌ها و ستاره‌ها دیگر بر هم نمی‌افتند',
  shiftText:
    'محور زمین مانند محور فرفره آرام می‌چرخد، هر حدود ۲۶ هزار سال یک بار. از این رو نقطه اعتدال بهاری در میان ستاره‌ها جابه‌جا می‌شود، هر حدود ۷۲ سال یک درجه. در روزگار باستان که برج‌ها نام گرفتند، هر یک کمابیش در جای صورت فلکی هم‌نامش بود. از آن پس نزدیک به یک برج کامل از هم فاصله گرفته‌اند. تقویم از برج‌ها، یعنی از فصل‌ها، پیروی می‌کند. به همین دلیل نوروز در بهار می‌ماند.',
  starsText:
    'پهنای صورت‌های فلکی هرگز برابر نبوده است. از حدود ۱۹۳۰ میلادی که مرزهایشان تعیین شد، خورشید از صورت سیزدهمی هم می‌گذرد: حوا یا مارافسای. این یکی برج نیست.',
  stars: 'صورت فلکی',
  days: 'روزها',
  ari: 'حمل',
  tau: 'ثور',
  gem: 'جوزا',
  cnc: 'سرطان',
  leo: 'اسد',
  vir: 'سنبله',
  lib: 'میزان',
  sco: 'عقرب',
  oph: 'مارافسای',
  sgr: 'قوس',
  cap: 'جدی',
  aqr: 'دلو',
  psc: 'حوت',
  sources:
    'جای خورشید و جابه‌جایی آرام نقطه اعتدال بر پایه کتاب Astronomical Algorithms از Jean Meeus حساب شده است. خط‌های میان ستاره‌ها شیوه‌ای رایج برای کشیدن شکل‌هاست، نه شیوه‌ای رسمی. حرکت خود ستاره‌ها در نظر گرفته نشده است. این فصل درباره اخترشناسی و تقویم است، نه طالع‌بینی.',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
