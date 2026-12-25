import type { Locale } from '@rojan/localization';

const en = {
  lead: 'Prayer times are times of the sun. Each of them stands for a position in the sky, and a clock only translates it. So they change with every day and every place, and in the far north some of them disappear.',
  arcTitle: 'The arc of the sun',
  arcText:
    'The curve shows how high the sun is during a day; below the line it is under the horizon. Choose a place, a day and a method, or press one of the times to bring the sun there.',
  arcLabel: 'Height of the sun over the day, with the prayer times',
  place: 'Place',
  own: 'My place: {name}',
  dayOfYear: 'Day of the year',
  timeOfDay: 'Time of day',
  height: 'Height of the sun',
  above: '{n}° above the horizon',
  below: '{n}° below the horizon',
  length: 'Length of the day',
  hours: '{h} h {m} min',
  highest: 'Highest at',
  noTimes:
    'On this day, the sun does not rise or does not set here. Without sunrise and sunset, there are no times to calculate, and Rojan does not invent any.',
  meaning: 'What the times mean',
  fajr: 'First light in the east. By the chosen method, the sun is {n}° below the horizon.',
  sunrise:
    'The upper edge of the sun appears. Its centre is still 0.8° below the horizon, because the air bends the light.',
  dhuhr: 'The sun has passed its highest point.',
  asr: 'The shadow has grown by the height of the object since noon.',
  sunset: 'The upper edge of the sun disappears.',
  maghrib:
    'The redness in the east is gone. By the chosen method, the sun is {n}° below the horizon.',
  'maghrib.sunset': 'The upper edge of the sun disappears.',
  isha: 'The last light in the west is gone. By the chosen method, the sun is {n}° below the horizon.',
  'isha.interval':
    'By the chosen method, a fixed time after sunset: {n} minutes, and 120 in Ramadan.',
  bounded:
    'In this short night, the sun does not reach {n}° below the horizon, or not in time. The rule for short nights from your settings gives the time.',
  midnight: 'Halfway between sunset and the next dawn.',
  workings: 'How dawn is calculated',
  workDeclination: 'latitude over which the sun stands (declination δ)',
  workNoon: 'noon at this place',
  workAngle:
    'angle by which the earth turns from dawn to noon: cos H = (sin(−{angle}°) − sin φ · sin δ) ÷ (cos φ · cos δ), with the latitude φ = {latitude}°',
  workDawn: 'dawn: noon less {n} minutes, as the earth takes 4 minutes for a degree',
  workNone:
    'The sun does not go {angle}° below the horizon in this night. The equation has no solution.',
  shadowTitle: 'The afternoon by the shadow',
  shadowText:
    'For the afternoon, no angle is agreed on, but a shadow. When the shadow of a stick is longer than at noon by the length of the stick, Asr begins. Move the time and watch.',
  shadowLabel: 'A stick and its shadow',
  shadowNow: 'The shadow is {n} times as long as the stick. At noon it is {noon} times.',
  shadowNone: 'The sun is below the horizon, so there is no shadow.',
  shadowLong: 'The sun is so low that the shadow does not fit into the drawing.',
  shadowNoon: 'Noon',
  shadowAsr: 'Asr',
  shadowNote:
    'Hanafi scholars count twice the length of the stick; Rojan shows the time for the single length. For the methods from Iran, it does not show a time of its own for the afternoon.',
  compareTitle: 'One dawn, many angles',
  compareText:
    'When exactly does it begin to dawn? The light comes so gradually that institutions have chosen different angles. This is the length of dawn until sunrise by each method, for the place and the day chosen above.',
  minutes: '{n} min',
  evening: '{name}: {n} min after sunset',
  neutral:
    'Some institutions add a few minutes to be on the safe side, so the same angle does not always give the same time. Rojan does not judge which method is right. If you are not sure, ask your community.',
  limited: 'Limited by the rule for short nights',
  northTitle: 'When the night is too short',
  northText:
    'In summer, the sun does not go down far in the north. If it does not reach the angle of the method, the sky never gets completely dark, and dawn has no beginning. Move the latitude.',
  northLabel: 'Lowest position of the sun in each night of the year at {n}° north',
  latitude: 'Latitude',
  north: '{n}° north',
  depthAxis: 'Lowest position of the sun at night',
  threshold: 'Angle of the method',
  daysWithout: 'In {n} nights, the sun does not go down {angle}°.',
  daysWithoutNone: 'In every night, the sun goes down {angle}° or more.',
  rules:
    'For such nights there are three common rules, which you can choose in the settings: dawn is at the middle of the night at the earliest; or in its last seventh; or in a part of the night that belongs to the angle. Rojan marks these times with an asterisk.',
  sources:
    'The curve follows Jean Meeus, “Astronomical Algorithms”, 2nd edition, chapters 12, 13 and 25. It was compared with times of sunrise and noon published by the US Naval Observatory. The times come from the library adhan, as everywhere in Rojan; the angles are those published by the institutions. Mountains and the height of a place are not considered, and in the last minute before the horizon, the weather matters too.',
};
type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  lead: 'Gebetszeiten sind Zeiten der Sonne. Jede steht für eine Stellung am Himmel, und die Uhr übersetzt sie nur. Deshalb ändern sie sich mit jedem Tag und jedem Ort, und weit im Norden verschwinden manche ganz.',
  arcTitle: 'Der Bogen der Sonne',
  arcText:
    'Die Kurve zeigt, wie hoch die Sonne im Lauf eines Tages steht; unter der Linie ist sie unter dem Horizont. Wähle Ort, Tag und Methode, oder drücke auf eine der Zeiten, um die Sonne dorthin zu bringen.',
  arcLabel: 'Höhe der Sonne im Tagesverlauf mit den Gebetszeiten',
  place: 'Ort',
  own: 'Mein Ort: {name}',
  dayOfYear: 'Tag des Jahres',
  timeOfDay: 'Uhrzeit',
  height: 'Höhe der Sonne',
  above: '{n}° über dem Horizont',
  below: '{n}° unter dem Horizont',
  length: 'Länge des Tages',
  hours: '{h} Std. {m} Min.',
  highest: 'Höchststand um',
  noTimes:
    'An diesem Tag geht die Sonne hier nicht auf oder nicht unter. Ohne Aufgang und Untergang gibt es keine Zeiten zu berechnen, und Rojan erfindet keine.',
  meaning: 'Was die Zeiten bedeuten',
  fajr: 'Erstes Licht im Osten. Nach der gewählten Methode steht die Sonne {n}° unter dem Horizont.',
  sunrise:
    'Der obere Rand der Sonne erscheint. Ihre Mitte ist noch 0,8° unter dem Horizont, denn die Luft lenkt das Licht ab.',
  dhuhr: 'Die Sonne hat ihren höchsten Punkt überschritten.',
  asr: 'Der Schatten ist seit dem Mittag um die Höhe des Gegenstands gewachsen.',
  sunset: 'Der obere Rand der Sonne verschwindet.',
  maghrib:
    'Die Röte im Osten ist verschwunden. Nach der gewählten Methode steht die Sonne {n}° unter dem Horizont.',
  'maghrib.sunset': 'Der obere Rand der Sonne verschwindet.',
  isha: 'Das letzte Licht im Westen ist verschwunden. Nach der gewählten Methode steht die Sonne {n}° unter dem Horizont.',
  'isha.interval':
    'Nach der gewählten Methode eine feste Zeit nach Sonnenuntergang: {n} Minuten, im Ramadan 120.',
  bounded:
    'In dieser kurzen Nacht erreicht die Sonne {n}° unter dem Horizont nicht oder nicht rechtzeitig. Die Zeit kommt aus der Regel für kurze Nächte in deinen Einstellungen.',
  midnight: 'Halber Weg zwischen Sonnenuntergang und der nächsten Morgendämmerung.',
  workings: 'So wird die Morgendämmerung berechnet',
  workDeclination: 'Breitengrad, über dem die Sonne steht (Deklination δ)',
  workNoon: 'Mittag an diesem Ort',
  workAngle:
    'Winkel, um den sich die Erde von der Dämmerung bis zum Mittag dreht: cos H = (sin(−{angle}°) − sin φ · sin δ) ÷ (cos φ · cos δ), mit der Breite φ = {latitude}°',
  workDawn: 'Dämmerung: Mittag minus {n} Minuten, denn für ein Grad braucht die Erde 4 Minuten',
  workNone:
    'In dieser Nacht sinkt die Sonne nicht {angle}° unter den Horizont. Die Gleichung hat keine Lösung.',
  shadowTitle: 'Der Nachmittag nach dem Schatten',
  shadowText:
    'Für den Nachmittag gilt kein Winkel, sondern ein Schatten. Wenn der Schatten eines Stabs um die Länge des Stabs länger ist als am Mittag, beginnt Asr. Verschiebe die Uhrzeit und sieh zu.',
  shadowLabel: 'Ein Stab und sein Schatten',
  shadowNow: 'Der Schatten ist {n}-mal so lang wie der Stab. Am Mittag ist er {noon}-mal so lang.',
  shadowNone: 'Die Sonne ist unter dem Horizont, es gibt also keinen Schatten.',
  shadowLong: 'Die Sonne steht so tief, dass der Schatten nicht in die Grafik passt.',
  shadowNoon: 'Mittag',
  shadowAsr: 'Asr',
  shadowNote:
    'Hanafitische Gelehrte rechnen mit der doppelten Länge des Stabs; Rojan zeigt die Zeit für die einfache. Bei den Methoden aus dem Iran zeigt es für den Nachmittag keine eigene Zeit.',
  compareTitle: 'Eine Dämmerung, viele Winkel',
  compareText:
    'Wann genau beginnt es zu dämmern? Das Licht kommt so allmählich, dass die Institutionen verschiedene Winkel gewählt haben. So lange dauert die Dämmerung bis zum Sonnenaufgang nach jeder Methode, für den oben gewählten Ort und Tag.',
  minutes: '{n} Min.',
  evening: '{name}: {n} Min. nach Sonnenuntergang',
  neutral:
    'Manche Institutionen schlagen zur Sicherheit ein paar Minuten auf, deshalb ergibt derselbe Winkel nicht immer dieselbe Zeit. Welche Methode richtig ist, bewertet Rojan nicht. Wenn du unsicher bist, frage deine Gemeinde.',
  limited: 'Durch die Regel für kurze Nächte begrenzt',
  northTitle: 'Wenn die Nacht zu kurz ist',
  northText:
    'Im Sommer sinkt die Sonne im Norden nicht tief. Erreicht sie den Winkel der Methode nicht, wird der Himmel nie ganz dunkel, und die Dämmerung hat keinen Anfang. Verschiebe den Breitengrad.',
  northLabel: 'Tiefster Stand der Sonne in jeder Nacht des Jahres auf {n}° Nord',
  latitude: 'Breitengrad',
  north: '{n}° Nord',
  depthAxis: 'Tiefster Stand der Sonne in der Nacht',
  threshold: 'Winkel der Methode',
  daysWithout: 'In {n} Nächten sinkt die Sonne nicht {angle}° tief.',
  daysWithoutNone: 'In jeder Nacht sinkt die Sonne {angle}° oder tiefer.',
  rules:
    'Für solche Nächte gibt es drei verbreitete Regeln, die du in den Einstellungen wählen kannst: Die Dämmerung beginnt frühestens in der Mitte der Nacht, oder in ihrem letzten Siebtel, oder in einem Teil der Nacht, der zum Winkel gehört. Rojan markiert solche Zeiten mit einem Stern.',
  sources:
    'Die Kurve folgt Jean Meeus, „Astronomical Algorithms“, 2. Auflage, Kapitel 12, 13 und 25. Sie wurde mit Zeiten für Sonnenaufgang und Mittag verglichen, die das US Naval Observatory veröffentlicht. Die Zeiten kommen wie überall in Rojan aus der Bibliothek adhan; die Winkel sind die von den Institutionen veröffentlichten. Berge und die Höhe des Orts sind nicht berücksichtigt, und nahe am Horizont spielt auch das Wetter eine Rolle.',
};

const fa: Texts = {
  lead: 'اوقات شرعی زمان‌های خورشیدند. هرکدام جایگاهی از خورشید در آسمان است و ساعت تنها آن را ترجمه می‌کند. از این رو با هر روز و هر مکان تغییر می‌کنند و در شمال دور برخی از آن‌ها ناپدید می‌شوند.',
  arcTitle: 'کمان خورشید',
  arcText:
    'این منحنی نشان می‌دهد خورشید در طول روز چه ارتفاعی دارد؛ زیر خط، خورشید زیر افق است. مکان، روز و روش را انتخاب کنید یا یکی از زمان‌ها را بزنید تا خورشید به آن‌جا برود.',
  arcLabel: 'ارتفاع خورشید در طول روز همراه با اوقات شرعی',
  place: 'مکان',
  own: 'مکان من: {name}',
  dayOfYear: 'روز سال',
  timeOfDay: 'ساعت روز',
  height: 'ارتفاع خورشید',
  above: '{n} درجه بالای افق',
  below: '{n} درجه زیر افق',
  length: 'طول روز',
  hours: '{h} ساعت و {m} دقیقه',
  highest: 'بالاترین نقطه در ساعت',
  noTimes:
    'در این روز خورشید این‌جا طلوع یا غروب نمی‌کند. بدون طلوع و غروب زمانی برای محاسبه نیست و روژان هم زمانی از خود نمی‌سازد.',
  meaning: 'هر زمان چه معنایی دارد',
  fajr: 'نخستین روشنایی در شرق. در روش انتخاب‌شده خورشید {n} درجه زیر افق است.',
  sunrise:
    'لبه بالایی خورشید پدیدار می‌شود. مرکز آن هنوز ۰٫۸ درجه زیر افق است، زیرا هوا نور را خم می‌کند.',
  dhuhr: 'خورشید از بالاترین نقطه خود گذشته است.',
  asr: 'سایه از ظهر به اندازه قد جسم بلندتر شده است.',
  sunset: 'لبه بالایی خورشید ناپدید می‌شود.',
  maghrib: 'سرخی شرق از میان رفته است. در روش انتخاب‌شده خورشید {n} درجه زیر افق است.',
  'maghrib.sunset': 'لبه بالایی خورشید ناپدید می‌شود.',
  isha: 'آخرین روشنایی در غرب از میان رفته است. در روش انتخاب‌شده خورشید {n} درجه زیر افق است.',
  'isha.interval': 'در روش انتخاب‌شده زمانی ثابت پس از غروب: {n} دقیقه و در رمضان ۱۲۰ دقیقه.',
  bounded:
    'در این شب کوتاه خورشید به {n} درجه زیر افق نمی‌رسد یا به‌موقع نمی‌رسد. زمان از قاعده شب‌های کوتاه در تنظیمات شما به دست می‌آید.',
  midnight: 'نیمه راه میان غروب آفتاب و سپیده‌دم بعدی.',
  workings: 'سپیده‌دم چگونه حساب می‌شود',
  workDeclination: 'عرض جغرافیایی جایی که خورشید بر فراز آن است (میل δ)',
  workNoon: 'ظهر در این مکان',
  workAngle:
    'زاویه‌ای که زمین از سپیده‌دم تا ظهر می‌چرخد: \u2066cos H = (sin(−{angle}°) − sin φ · sin δ) ÷ (cos φ · cos δ)\u2069، با عرض جغرافیایی \u2066φ = {latitude}°\u2069',
  workDawn: 'سپیده‌دم: ظهر منهای {n} دقیقه، چون زمین برای هر درجه ۴ دقیقه نیاز دارد',
  workNone: 'در این شب خورشید تا {angle} درجه زیر افق پایین نمی‌رود. معادله جوابی ندارد.',
  shadowTitle: 'عصر از روی سایه',
  shadowText:
    'برای عصر نه یک زاویه، بلکه سایه تعیین‌کننده است. هنگامی که سایه یک چوب به اندازه قد آن از سایه ظهر بلندتر شود، وقت عصر آغاز می‌شود. ساعت را جابه‌جا کنید و ببینید.',
  shadowLabel: 'یک چوب و سایه آن',
  shadowNow: 'سایه {n} برابر چوب است. در ظهر {noon} برابر است.',
  shadowNone: 'خورشید زیر افق است، پس سایه‌ای نیست.',
  shadowLong: 'خورشید آن‌قدر پایین است که سایه در شکل جا نمی‌شود.',
  shadowNoon: 'ظهر',
  shadowAsr: 'عصر',
  shadowNote:
    'فقیهان حنفی دو برابر قد چوب را در نظر می‌گیرند؛ روژان زمان یک برابر را نشان می‌دهد. در روش‌های ایران، روژان برای عصر زمان جداگانه‌ای نشان نمی‌دهد.',
  compareTitle: 'یک سپیده‌دم، چند زاویه',
  compareText:
    'سپیده‌دم دقیقاً کی آغاز می‌شود؟ روشنایی چنان کم‌کم می‌آید که نهادها زاویه‌های گوناگونی برگزیده‌اند. این فاصله سپیده‌دم تا طلوع آفتاب در هر روش است، برای مکان و روزی که در بالا انتخاب شده.',
  minutes: '{n} دقیقه',
  evening: '{name}: {n} دقیقه پس از غروب',
  neutral:
    'برخی نهادها برای احتیاط چند دقیقه می‌افزایند؛ از این رو زاویه یکسان همیشه زمان یکسان نمی‌دهد. روژان درباره این‌که کدام روش درست است داوری نمی‌کند. اگر مطمئن نیستید، از مرجع خود بپرسید.',
  limited: 'محدودشده با قاعده شب‌های کوتاه',
  northTitle: 'هنگامی که شب کوتاه است',
  northText:
    'در تابستان خورشید در شمال زیاد پایین نمی‌رود. اگر به زاویه روش نرسد، آسمان هرگز کاملاً تاریک نمی‌شود و سپیده‌دم آغازی ندارد. عرض جغرافیایی را جابه‌جا کنید.',
  northLabel: 'پایین‌ترین جای خورشید در هر شب سال در عرض {n} درجه شمالی',
  latitude: 'عرض جغرافیایی',
  north: '{n} درجه شمالی',
  depthAxis: 'پایین‌ترین جای خورشید در شب',
  threshold: 'زاویه روش',
  daysWithout: 'در {n} شب خورشید تا {angle} درجه پایین نمی‌رود.',
  daysWithoutNone: 'در همه شب‌ها خورشید {angle} درجه یا بیشتر پایین می‌رود.',
  rules:
    'برای چنین شب‌هایی سه قاعده رایج هست که می‌توانید در تنظیمات انتخاب کنید: سپیده‌دم زودتر از نیمه‌شب نیست؛ یا در یک‌هفتم پایانی شب است؛ یا در بخشی از شب که با زاویه متناسب است. روژان این زمان‌ها را با ستاره نشان می‌دهد.',
  sources:
    'منحنی بر پایه کتاب «الگوریتم‌های نجومی» ژان میوس، ویراست دوم، فصل‌های ۱۲، ۱۳ و ۲۵ است و با زمان‌های طلوع و ظهرِ منتشرشده رصدخانه نیروی دریایی آمریکا سنجیده شده است. زمان‌ها مانند همه‌جای روژان از کتابخانه adhan می‌آیند و زاویه‌ها همان‌هایی‌اند که نهادها منتشر کرده‌اند. کوه‌ها و ارتفاع مکان در نظر گرفته نشده‌اند و نزدیک افق، وضع هوا هم اثر دارد.',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
