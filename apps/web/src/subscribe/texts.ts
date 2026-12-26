import type { Locale } from '@rojan/localization';

/** Names of buttons are between two stars, as the programs write them. */
const en = {
  title: 'Iranian holidays in your calendar',
  lead: 'Show the public holidays of Iran in the calendar that you use every day, such as Google Calendar, Apple Calendar or Outlook. It is free and needs no account with Rojan.',
  subscribe: 'Subscribe',
  'subscribe.lead':
    'Your calendar reads the holidays from this address, and looks for changes by itself. When Iran announces a holiday of the moon on another day, it moves in your calendar as well.',
  address: 'Address of the calendar',
  copy: 'Copy the address',
  copied: 'Copied.',
  'copy.failed': 'Copying is not possible here. Select the address and copy it yourself.',
  open: 'Open in the calendar of this device',
  'open.hint':
    'This works on iPhone, iPad and Mac, and with many calendar programs. For Google Calendar, follow the steps below.',
  google: 'Google Calendar',
  'google.1': 'Copy the address above, and open Google Calendar in a browser on a computer.',
  'google.2': 'Next to **Other calendars**, click **Add other calendars**, and then **From URL**.',
  'google.3': 'Paste the address and click **Add calendar**.',
  'google.more':
    'The app of Google on the phone cannot do this. Afterwards, the holidays appear there as well, if this calendar is switched on in its settings.',
  apple: 'iPhone, iPad and Mac',
  'apple.1':
    'On the device itself, the button above is enough. To enter the address yourself, copy it first.',
  'apple.2':
    'On iPhone and iPad, open the Calendar app and tap **Calendars**, **Add Calendar** and **Add Subscription Calendar**. Paste the address and confirm.',
  'apple.3':
    'On a Mac, choose **File** and **New Calendar Subscription** in the Calendar app. Paste the address and click **Subscribe**.',
  'apple.more': 'With iCloud as the account, the holidays appear on all your Apple devices.',
  outlook: 'Outlook',
  'outlook.1': 'Copy the address above, and open the calendar of Outlook in a browser.',
  'outlook.2': 'Click **Add calendar**, and then **Subscribe from web**.',
  'outlook.3': 'Paste the address, give the calendar a name and click **Import**.',
  'outlook.more': 'Microsoft says that a change can take more than 24 hours to appear.',
  file: 'Or save a file',
  'file.lead':
    'You can import the file into a calendar once. It does not change afterwards, so later corrections are missing. If you are unsure, subscribe instead.',
  save: 'Save the calendar file',
  good: 'Good to know',
  'good.1':
    'It contains the public holidays of the Persian years {first} to {last}. A new year is added when its official calendar has been published.',
  'good.2':
    'Some days depend on the moon. As long as they are not final, the description of the day says so.',
  'good.3':
    'How often a calendar looks for changes is up to that calendar. It can take a day or longer.',
  'good.4':
    'The program or company behind your calendar loads the file from the website of Rojan. Nothing about your events is sent there.',
  'good.5': 'You can remove the calendar in your program at any time.',
  calendar: 'Calendar {year} with all holidays',
  // In the file
  name: 'Public holidays in Iran',
  note: 'Public holiday in Iran',
  unsure: 'Date not officially confirmed, can differ by a day',
};
export type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  title: 'Iranische Feiertage in deinem Kalender',
  lead: 'Zeige die gesetzlichen Feiertage Irans in dem Kalender, den du jeden Tag benutzt, zum Beispiel Google Kalender, Apple Kalender oder Outlook. Kostenlos und ohne Konto bei Rojan.',
  subscribe: 'Abonnieren',
  'subscribe.lead':
    'Dein Kalender liest die Feiertage von dieser Adresse und sucht selbst nach Änderungen. Wenn der Iran einen Feiertag des Mondkalenders auf einen anderen Tag legt, verschiebt er sich auch bei dir.',
  address: 'Adresse des Kalenders',
  copy: 'Adresse kopieren',
  copied: 'Kopiert.',
  'copy.failed': 'Kopieren ist hier nicht möglich. Markiere die Adresse und kopiere sie selbst.',
  open: 'Im Kalender dieses Geräts öffnen',
  'open.hint':
    'Das klappt auf iPhone, iPad und Mac und mit vielen Kalenderprogrammen. Für Google Kalender folge den Schritten unten.',
  google: 'Google Kalender',
  'google.1': 'Kopiere die Adresse oben und öffne Google Kalender am Computer in einem Browser.',
  'google.2':
    'Klicke neben **Weitere Kalender** auf **Weitere Kalender hinzufügen** und dann auf **Per URL**.',
  'google.3': 'Füge die Adresse ein und klicke auf **Kalender hinzufügen**.',
  'google.more':
    'In der App von Google auf dem Handy geht das nicht. Danach erscheinen die Feiertage auch dort, wenn dieser Kalender in ihren Einstellungen eingeschaltet ist.',
  apple: 'iPhone, iPad und Mac',
  'apple.1':
    'Auf dem Gerät selbst genügt der Knopf oben. Um die Adresse selbst einzugeben, kopiere sie zuerst.',
  'apple.2':
    'Öffne auf iPhone und iPad die App Kalender und tippe auf **Kalender**, **Hinzufügen** und **Kalenderabonnement hinzufügen**. Füge die Adresse ein und bestätige.',
  'apple.3':
    'Wähle am Mac in der App Kalender **Datei** und **Neues Kalenderabonnement**. Füge die Adresse ein und klicke auf **Abonnieren**.',
  'apple.more': 'Mit iCloud als Account erscheinen die Feiertage auf allen deinen Apple-Geräten.',
  outlook: 'Outlook',
  'outlook.1': 'Kopiere die Adresse oben und öffne den Kalender von Outlook in einem Browser.',
  'outlook.2': 'Klicke auf **Kalender hinzufügen** und dann auf **Vom Web abonnieren**.',
  'outlook.3': 'Füge die Adresse ein, gib dem Kalender einen Namen und klicke auf **Importieren**.',
  'outlook.more': 'Laut Microsoft kann es mehr als 24 Stunden dauern, bis eine Änderung erscheint.',
  file: 'Oder eine Datei speichern',
  'file.lead':
    'Die Datei kannst du einmal in einen Kalender importieren. Danach ändert sie sich nicht mehr, spätere Korrekturen fehlen also. Wenn du unsicher bist, abonniere lieber.',
  save: 'Kalenderdatei speichern',
  good: 'Gut zu wissen',
  'good.1':
    'Enthalten sind die gesetzlichen Feiertage der persischen Jahre {first} bis {last}. Ein neues Jahr kommt dazu, wenn sein amtlicher Kalender veröffentlicht ist.',
  'good.2':
    'Manche Tage hängen vom Mond ab. Solange sie nicht endgültig feststehen, steht das in der Beschreibung des Tages.',
  'good.3':
    'Wie oft ein Kalender nach Änderungen sucht, entscheidet er selbst. Es kann einen Tag oder länger dauern.',
  'good.4':
    'Das Programm oder die Firma hinter deinem Kalender lädt die Datei von der Website von Rojan. Über deine Termine wird dabei nichts dorthin gesendet.',
  'good.5': 'Du kannst den Kalender in deinem Programm jederzeit wieder entfernen.',
  calendar: 'Kalender {year} mit allen Feiertagen',
  name: 'Gesetzliche Feiertage im Iran',
  note: 'Gesetzlicher Feiertag im Iran',
  unsure: 'Datum nicht amtlich bestätigt, kann um einen Tag abweichen',
};

const fa: Texts = {
  title: 'تعطیلات رسمی ایران در تقویم شما',
  lead: 'تعطیلات رسمی ایران را در همان تقویمی ببینید که هر روز استفاده می‌کنید، مانند تقویم گوگل، تقویم اپل یا اوت‌لوک. رایگان است و به حساب کاربری در روژان نیاز ندارد.',
  subscribe: 'اشتراک',
  'subscribe.lead':
    'تقویم شما تعطیلات را از این نشانی می‌خواند و خودش تغییرات را پیدا می‌کند. اگر یک تعطیلی قمری در ایران به روز دیگری اعلام شود، در تقویم شما هم جابه‌جا می‌شود.',
  address: 'نشانی تقویم',
  copy: 'کپی نشانی',
  copied: 'کپی شد.',
  'copy.failed': 'کپی در اینجا ممکن نیست. نشانی را انتخاب و خودتان کپی کنید.',
  open: 'باز کردن در تقویم همین دستگاه',
  'open.hint':
    'در آیفون، آیپد و مک و در بسیاری از برنامه‌های تقویم کار می‌کند. برای تقویم گوگل مراحل زیر را دنبال کنید.',
  google: 'تقویم گوگل',
  'google.1': 'نشانی بالا را کپی کنید و تقویم گوگل را در مرورگر رایانه باز کنید.',
  'google.2':
    'کنار **تقویم‌های دیگر** روی **افزودن تقویم‌های دیگر** و سپس **از نشانی وب** کلیک کنید.',
  'google.3': 'نشانی را بچسبانید و روی **افزودن تقویم** کلیک کنید.',
  'google.more':
    'این کار در برنامه گوشی گوگل ممکن نیست. پس از آن، اگر این تقویم در تنظیمات برنامه روشن باشد، تعطیلات در گوشی هم دیده می‌شود.',
  apple: 'آیفون، آیپد و مک',
  'apple.1':
    'روی خود دستگاه همان دکمه بالا کافی است. اگر می‌خواهید نشانی را خودتان وارد کنید، اول آن را کپی کنید.',
  'apple.2':
    'در آیفون و آیپد برنامه تقویم را باز کنید و به ترتیب **Calendars**، **Add Calendar** و **Add Subscription Calendar** را بزنید. نشانی را بچسبانید و تأیید کنید.',
  'apple.3':
    'در مک، در برنامه تقویم **File** و سپس **New Calendar Subscription** را انتخاب کنید. نشانی را بچسبانید و روی **Subscribe** کلیک کنید.',
  'apple.more': 'اگر حساب iCloud را انتخاب کنید، تعطیلات در همه دستگاه‌های اپل شما دیده می‌شود.',
  outlook: 'اوت‌لوک',
  'outlook.1': 'نشانی بالا را کپی کنید و تقویم اوت‌لوک را در مرورگر باز کنید.',
  'outlook.2': 'روی **Add calendar** و سپس **Subscribe from web** کلیک کنید.',
  'outlook.3': 'نشانی را بچسبانید، نامی برای تقویم بنویسید و روی **Import** کلیک کنید.',
  'outlook.more': 'به گفته مایکروسافت ممکن است دیده‌شدن یک تغییر بیش از ۲۴ ساعت طول بکشد.',
  file: 'یا ذخیره یک فایل',
  'file.lead':
    'این فایل را می‌توانید یک بار به تقویم خود وارد کنید. پس از آن دیگر تغییر نمی‌کند و اصلاحات بعدی را ندارد. اگر مطمئن نیستید، اشتراک بهتر است.',
  save: 'ذخیره فایل تقویم',
  good: 'خوب است بدانید',
  'good.1':
    'تعطیلات رسمی سال‌های {first} تا {last} هجری شمسی در آن است. هر سال تازه پس از انتشار تقویم رسمی آن افزوده می‌شود.',
  'good.2':
    'بعضی روزها به رؤیت ماه بستگی دارد. تا وقتی قطعی نشده‌اند، در توضیح همان روز نوشته شده است.',
  'good.3':
    'هر تقویم خودش تعیین می‌کند که چند وقت یک بار تغییرات را بخواند. ممکن است یک روز یا بیشتر طول بکشد.',
  'good.4':
    'برنامه یا شرکت سازنده تقویم شما فایل را از وب‌سایت روژان می‌خواند. چیزی درباره رویدادهای شما به آنجا فرستاده نمی‌شود.',
  'good.5': 'هر زمان بخواهید می‌توانید این تقویم را در برنامه خود حذف کنید.',
  calendar: 'تقویم {year} با همه تعطیلات',
  name: 'تعطیلات رسمی ایران',
  note: 'تعطیل رسمی در ایران',
  unsure: 'تاریخ به‌طور رسمی تأیید نشده و ممکن است یک روز تفاوت داشته باشد',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
