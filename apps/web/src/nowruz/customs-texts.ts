import type { Locale } from '@rojan/localization';

const en = {
  customsTitle: 'Customs',
  customsLead:
    'What people do differs from place to place and from family to family. Many customs are old, but for some nobody knows how old.',
  haftSin: 'Haft Sin, the table of the new year',
  haftSinText:
    'Around the moment of the new year, families gather at a table with seven things whose Persian names begin with the letter Sin. Tap a number in the picture. How the custom came about is unclear.',
  haftSinAlt:
    'A table for Nowruz with sprouts, a bowl of samanu, oleaster fruits, vinegar, garlic, apples, sumac, painted eggs, a mirror and goldfish in a glass',
  haftSinCaption: 'A Haft Sin table in Iran.',
  sabzeh: 'Sabzeh: sprouts of wheat, barley or lentils, for rebirth',
  samanu: 'Samanu: a sweet pudding of wheat sprouts, for sweetness',
  senjed: 'Senjed: fruits of the oleaster, for love and fertility',
  serkeh: 'Serkeh: vinegar, for a long life',
  sib: 'Sib: apple, for beauty',
  sir: 'Sir: garlic, for health',
  somaq: 'Somaq: sumac, a sour red spice',
  more: 'Other things may take the place of one of them, such as hyacinths (sonbol) or coins (sekkeh, for wealth). Beside them are often a mirror, candles, painted eggs, goldfish, and a book, such as the poems of Hafez, the Shahnameh or the Quran.',
  fire: 'Chaharshanbe Suri, the evening of fires',
  when: 'For Nowruz {year}: {date}',
  fireText:
    'On the evening before the last Wednesday of the old year, people light small fires outdoors and jump over them. To the fire they say “My yellow to you, your red to me”: it shall take weakness and give strength.',
  nature: 'Sizdah Bedar, the thirteenth day',
  natureText:
    'On 13 Farvardin the festival ends outdoors, with a picnic. The sprouts of the Haft Sin table are given to running water, and some tie knots into the grass and make a wish. In Iran, this day is a public holiday.',
  historyTitle: 'A short history',
  history1:
    'The origins of Nowruz are obscure. It probably began as a spring festival of herders. In legend, King Jamshid founded it; so tells the Shahnameh, written about the year 1000.',
  history2:
    'Some scholars see Nowruz on the reliefs of Persepolis, where peoples of the empire bring gifts to the king. That is an assumption.',
  history3:
    'The festival is well attested for the Sasanians (3rd to 7th century): people cleaned their houses, put on new clothes and gave presents, and kings were crowned. It lived on after the arrival of Islam.',
  history4:
    'Its date wandered through the seasons until the calendar reform of 1079 tied it to the beginning of spring.',
  history5:
    'In 2024, UNESCO renewed its entry in the list of the intangible cultural heritage of humanity, for thirteen countries from Türkiye to Mongolia.',
  reformLink: 'More about the reform in the history of the calendar',
  persepolisAlt: 'Relief of a stairway in Persepolis with rows of people who carry gifts',
  persepolisCaption: 'The stairway of the Apadana in Persepolis in the 19th century.',
  faqTitle: 'Questions and answers',
  q1: 'When is Nowruz {year}?',
  a1: 'The year {year} begins on {weekday}, {date}, at {time} in Iran. The first day of the new year is {firstWeekday}, {first}.',
  q2: 'At what time does Nowruz begin in London, New York and Berlin?',
  a2: 'In London on {london}, in New York on {newYork}, and in Berlin on {berlin}, always in local time.',
  q3: 'Why is Nowruz at another time every year?',
  a3: 'The earth needs almost six hours more than 365 days for its way around the sun. So the moment comes almost six hours later each year, until a leap day moves it back.',
  q4: 'How long does Nowruz last?',
  a4: 'Thirteen days, from 1 Farvardin to Sizdah Bedar; in {year} that is {last}. The first four days and the thirteenth are public holidays in Iran.',
  q5: 'Who celebrates Nowruz?',
  a5: 'People of different religions and languages. The entry of UNESCO names Afghanistan, Azerbaijan, India, Iran, Iraq, Kazakhstan, Kyrgyzstan, Mongolia, Pakistan, Tajikistan, Türkiye, Turkmenistan and Uzbekistan.',
  sources: 'Sources',
};
export type CustomsTexts = Record<keyof typeof en, string>;

const de: CustomsTexts = {
  customsTitle: 'Bräuche',
  customsLead:
    'Was man tut, ist je nach Gegend und Familie verschieden. Viele Bräuche sind alt; wie alt, weiß man nicht bei allen.',
  haftSin: 'Haft Sin, der Tisch zum neuen Jahr',
  haftSinText:
    'Zum Jahreswechsel versammelt sich die Familie um einen Tisch mit sieben Dingen, deren persische Namen mit dem Buchstaben Sin beginnen. Tippe auf eine Zahl im Bild. Wie der Brauch entstand, ist unklar.',
  haftSinAlt:
    'Ein Nouruz-Tisch mit Sprossen, einer Schale Samanu, Früchten der Ölweide, Essig, Knoblauch, Äpfeln, Sumach, bemalten Eiern, einem Spiegel und Goldfischen im Glas',
  haftSinCaption: 'Ein Haft-Sin-Tisch im Iran.',
  sabzeh: 'Sabze: Sprossen aus Weizen, Gerste oder Linsen, für die Wiedergeburt',
  samanu: 'Samanu: süßer Brei aus Weizenkeimen, für die Süße',
  senjed: 'Sendsched: Früchte der Ölweide, für Liebe und Fruchtbarkeit',
  serkeh: 'Serke: Essig, für ein langes Leben',
  sib: 'Sib: Apfel, für die Schönheit',
  sir: 'Sir: Knoblauch, für die Gesundheit',
  somaq: 'Somaq: Sumach, ein saures rotes Gewürz',
  more: 'Anderes kann an die Stelle eines der sieben treten, etwa Hyazinthen (Sonbol) oder Münzen (Sekke, für Wohlstand). Daneben stehen oft Spiegel, Kerzen, bemalte Eier, Goldfische und ein Buch, zum Beispiel die Gedichte von Hafis, das Schahname oder der Koran.',
  fire: 'Tschahar Schanbe Suri, der Abend der Feuer',
  when: 'Zu Nouruz {year}: {date}',
  fireText:
    'Am Abend vor dem letzten Mittwoch des alten Jahres zündet man draußen kleine Feuer an und springt darüber. Zum Feuer sagt man „Mein Gelb für dich, dein Rot für mich“: Es soll die Schwäche nehmen und Kraft geben.',
  nature: 'Sizdah Bedar, der dreizehnte Tag',
  natureText:
    'Am 13. Farwardin endet das Fest draußen in der Natur mit einem Picknick. Die Sprossen vom Haft-Sin-Tisch übergibt man fließendem Wasser, und manche knoten Gräser und wünschen sich etwas. Im Iran ist der Tag ein gesetzlicher Feiertag.',
  historyTitle: 'Kurze Geschichte',
  history1:
    'Der Ursprung von Nouruz liegt im Dunkeln. Vermutlich begann es als Frühlingsfest von Hirten. In der Legende stiftete es König Dschamschid; so erzählt es das Schahname, geschrieben um das Jahr 1000.',
  history2:
    'Manche Forscher erkennen Nouruz auf den Reliefs von Persepolis, wo Völker des Reiches dem König Geschenke bringen. Das ist eine Vermutung.',
  history3:
    'Gut belegt ist das Fest für die Sasaniden (3. bis 7. Jahrhundert): Man putzte das Haus, zog neue Kleider an und beschenkte sich, und Könige wurden gekrönt. Auch nach der Ankunft des Islam lebte es weiter.',
  history4:
    'Sein Datum wanderte durch die Jahreszeiten, bis die Kalenderreform von 1079 es an den Frühlingsanfang band.',
  history5:
    '2024 erneuerte die UNESCO den Eintrag in die Liste des immateriellen Kulturerbes der Menschheit, für dreizehn Länder von der Türkei bis zur Mongolei.',
  reformLink: 'Mehr zur Reform in der Geschichte des Kalenders',
  persepolisAlt:
    'Relief an einer Treppe in Persepolis mit Reihen von Menschen, die Geschenke tragen',
  persepolisCaption: 'Die Treppe des Apadana in Persepolis im 19. Jahrhundert.',
  faqTitle: 'Fragen und Antworten',
  q1: 'Wann ist Nouruz {year}?',
  a1: 'Das Jahr {year} beginnt am {weekday}, {date}, um {time} Uhr im Iran. Der erste Tag des neuen Jahres ist {firstWeekday}, der {first}.',
  q2: 'Um wie viel Uhr beginnt Nouruz in Deutschland, Österreich und der Schweiz?',
  a2: 'Dort beginnt das neue Jahr am {berlin} Uhr. In London ist es dann {london} Uhr, in New York {newYork} Uhr.',
  q3: 'Warum ist Nouruz jedes Jahr zu einer anderen Zeit?',
  a3: 'Die Erde braucht für ihren Weg um die Sonne fast sechs Stunden länger als 365 Tage. Darum kommt der Moment jedes Jahr fast sechs Stunden später, bis ein Schalttag ihn zurückholt.',
  q4: 'Wie lange dauert Nouruz?',
  a4: 'Dreizehn Tage, vom 1. Farwardin bis Sizdah Bedar; {year} ist das {last}. Die ersten vier Tage und der dreizehnte sind im Iran gesetzliche Feiertage.',
  q5: 'Wer feiert Nouruz?',
  a5: 'Menschen verschiedener Religionen und Sprachen. Der Eintrag der UNESCO nennt Afghanistan, Aserbaidschan, Indien, Irak, Iran, Kasachstan, Kirgisistan, die Mongolei, Pakistan, Tadschikistan, die Türkei, Turkmenistan und Usbekistan.',
  sources: 'Quellen',
};

const fa: CustomsTexts = {
  customsTitle: 'آیین‌ها',
  customsLead:
    'آیین‌ها در هر منطقه و خانواده متفاوت است. بسیاری از آن‌ها کهن‌اند، اما دیرینگی همه آن‌ها روشن نیست.',
  haftSin: 'سفره هفت‌سین',
  haftSinText:
    'هنگام تحویل سال، خانواده گرد سفره‌ای می‌نشیند که هفت چیز با نام‌هایی آغازشده با حرف «س» در آن است. روی یکی از شماره‌های تصویر بزنید. چگونگی پیدایش این رسم روشن نیست.',
  haftSinAlt:
    'سفره نوروزی با سبزه، کاسه سمنو، سنجد، سرکه، سیر، سیب، سماق، تخم‌مرغ رنگی، آینه و ماهی قرمز در تنگ',
  haftSinCaption: 'یک سفره هفت‌سین در ایران.',
  sabzeh: 'سبزه: گندم، جو یا عدس جوانه‌زده، نشانه زایش دوباره',
  samanu: 'سمنو: خوراکی شیرین از جوانه گندم، نشانه شیرینی زندگی',
  senjed: 'سنجد: نشانه عشق و باروری',
  serkeh: 'سرکه: نشانه عمر دراز',
  sib: 'سیب: نشانه زیبایی',
  sir: 'سیر: نشانه تندرستی',
  somaq: 'سماق: چاشنی ترش و سرخ‌رنگ',
  more: 'گاهی چیزهای دیگری مانند سنبل یا سکه (نشانه دارایی) جای یکی از آن‌ها را می‌گیرد. در کنارشان اغلب آینه، شمع، تخم‌مرغ رنگی، ماهی قرمز و کتابی مانند دیوان حافظ، شاهنامه یا قرآن می‌گذارند.',
  fire: 'چهارشنبه‌سوری',
  when: 'برای نوروز {year}: {date}',
  fireText:
    'در شامگاه پیش از آخرین چهارشنبه سال، مردم بیرون از خانه آتش‌های کوچک می‌افروزند و از روی آن‌ها می‌پرند. به آتش می‌گویند: «زردی من از تو، سرخی تو از من»؛ تا سستی را بگیرد و نیرو بدهد.',
  nature: 'سیزده‌به‌در',
  natureText:
    'در ۱۳ فروردین، نوروز با گردش در طبیعت پایان می‌یابد. سبزه هفت‌سین را به آب روان می‌سپارند و برخی سبزه گره می‌زنند و آرزو می‌کنند. این روز در ایران تعطیل رسمی است.',
  historyTitle: 'تاریخچه کوتاه',
  history1:
    'خاستگاه نوروز روشن نیست. احتمالاً در آغاز جشن بهاری شبانان بوده است. در افسانه‌ها جمشید بنیان‌گذار آن است؛ شاهنامه، سروده‌شده در حدود سال ۱۰۰۰ میلادی، چنین می‌گوید.',
  history2:
    'برخی پژوهشگران نقش‌برجسته‌های تخت جمشید را که در آن مردمان شاهنشاهی برای شاه هدیه می‌آورند، به نوروز ربط می‌دهند. این تنها یک گمان است.',
  history3:
    'برگزاری این جشن در دوره ساسانی (سده‌های سوم تا هفتم میلادی) به‌خوبی گواهی شده است: مردم خانه‌تکانی می‌کردند، جامه نو می‌پوشیدند و هدیه می‌دادند و شاهان تاج‌گذاری می‌کردند. نوروز پس از ورود اسلام نیز پابرجا ماند.',
  history4:
    'زمان نوروز در فصل‌ها جابه‌جا می‌شد تا آنکه اصلاح تقویم در سال ۱۰۷۹ میلادی آن را به آغاز بهار پیوند داد.',
  history5:
    'یونسکو در سال ۲۰۲۴ ثبت نوروز در فهرست میراث فرهنگی ناملموس بشریت را برای سیزده کشور، از ترکیه تا مغولستان، نو کرد.',
  reformLink: 'درباره این اصلاح در تاریخ تقویم',
  persepolisAlt: 'نقش‌برجسته پلکانی در تخت جمشید با ردیف‌هایی از مردم که هدیه می‌آورند',
  persepolisCaption: 'پلکان آپادانا در تخت جمشید، سده نوزدهم میلادی.',
  faqTitle: 'پرسش‌ها و پاسخ‌ها',
  q1: 'نوروز {year} چه روزی است و سال چه ساعتی تحویل می‌شود؟',
  a1: 'سال {year} به وقت ایران {weekday} {date} ساعت {time} تحویل می‌شود. نخستین روز سال نو {firstWeekday} {first} است.',
  q2: 'سال نو در لندن، نیویورک و برلین چه ساعتی تحویل می‌شود؟',
  a2: 'به وقت محلی، در لندن {london}، در نیویورک {newYork} و در برلین {berlin}.',
  q3: 'چرا ساعت تحویل سال هر سال فرق می‌کند؟',
  a3: 'زمین برای گردش به دور خورشید نزدیک شش ساعت بیش از ۳۶۵ روز زمان می‌خواهد. پس این لحظه هر سال نزدیک شش ساعت دیرتر می‌رسد، تا آنکه روز کبیسه آن را به عقب برمی‌گرداند.',
  q4: 'نوروز چند روز است؟',
  a4: 'سیزده روز، از ۱ فروردین تا سیزده‌به‌در که در سال {year} {last} است. چهار روز نخست و روز سیزدهم در ایران تعطیل رسمی است.',
  q5: 'چه کسانی نوروز را جشن می‌گیرند؟',
  a5: 'مردمانی با دین‌ها و زبان‌های گوناگون. در پرونده یونسکو نام افغانستان، ازبکستان، ایران، پاکستان، تاجیکستان، ترکمنستان، ترکیه، جمهوری آذربایجان، عراق، قرقیزستان، قزاقستان، مغولستان و هند آمده است.',
  sources: 'منابع',
};

export const CUSTOMS: Record<Locale, CustomsTexts> = { en, de, fa };

/** Works that were read for these texts. */
export const LINKS = [
  [
    'E. Yarshater, “Nowruz”, Encyclopedia of Religion',
    'https://www.encyclopedia.com/environment/encyclopedias-almanacs-transcripts-and-maps/nowruz',
  ],
  [
    'Haft Sin, National Museum of Asian Art',
    'https://archive.asia.si.edu/events/nowruz/haft-sin.asp',
  ],
  [
    'UNESCO, Representative List, 2024',
    'https://ich.unesco.org/en/RL/nawrouz-novruz-nowrouz-nowrouz-nawrouz-nauryz-nooruz-nowruz-navruz-nevruz-nowruz-navruz-02097',
  ],
  [
    'Global Voices, “In Iran, It’s Norooz Tradition to Jump Over Fire”',
    'https://globalvoices.org/2016/03/16/in-iran-its-norooz-tradition-to-jump-over-fire-for-good-luck/',
  ],
  ['Wikipedia, “Haft-sin”', 'https://en.wikipedia.org/wiki/Haft-sin'],
  ['Wikipedia, “Sizdah Be-dar”', 'https://en.wikipedia.org/wiki/Sizdah_Be-dar'],
] as const;
