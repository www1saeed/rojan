import type { Locale } from '@rojan/localization';

/** Names of buttons are between two stars, as the device writes them. */
const en = {
  title: 'Install Rojan',
  lead: 'Put Rojan on your home screen or among your programs. It then opens like an app, in a window of its own, and works without a connection. It is free and needs no account.',
  now: 'Install now',
  installed: 'You are using the installed app already.',

  ios: 'iPhone and iPad',
  'ios.lead':
    'There is no download from the App Store. You add this website to the home screen, and it becomes an app.',
  'ios.1': 'Open this page in Safari',
  'ios.1.more':
    'If you came here from Telegram, Instagram or another app, choose **Open in Safari** in its menu first.',
  'ios.2': 'Tap the share button',
  'ios.2.more':
    'It is the square with an arrow pointing up. In newer versions of iOS, it is behind the menu button next to the address: tap that one, and then **Share**.',
  'ios.3': 'Choose “Add to Home Screen”',
  'ios.3.more':
    'Scroll down in the list, or tap **View More**. If it is not there, tap **Edit Actions** at the end of the list and add it.',
  'ios.4': 'Confirm with “Add”',
  'ios.4.more':
    'Leave **Open as Web App** switched on, if you see it. From now on, open Rojan with its icon.',
  'ios.data': 'Take your events with you',
  'ios.data.1':
    'The app on the home screen has a storage of its own. Events that you have added in Safari are not in it.',
  'ios.data.2':
    'So save a backup in the settings of Rojan in Safari first, and restore it in the installed app.',
  'ios.data.3':
    'Safari may delete the data of a website after seven days without a visit. The installed app is not affected by that. Save a backup from time to time anyway, and always before you remove the icon.',
  'ios.good': 'Good to know',
  'ios.good.1':
    'Notifications work from iOS 16.4 on, only in the installed app, and only while it is open: there is no server that could send them. Allow them in the settings of Rojan, under reminders.',
  'ios.good.2':
    'For a reminder that always comes, share the event from Rojan with the calendar of your iPhone.',
  'ios.good.3':
    'It updates itself. When a new version is ready, Rojan says so, and one tap applies it.',
  settings: 'Open the settings',

  android: 'Android',
  'android.app': 'The app for Android',
  'android.app.lead':
    'It can do more than the website: it reminds you while it is closed, rings at prayer times, shows your day in a widget and reads the calendars of your phone. It has no permission to use the internet.',
  'android.app.1': 'Download the file and open it.',
  'android.app.2':
    'Android asks whether your browser may install apps, because this one does not come from a store. Allow it, and tap **Install**.',
  'android.app.3':
    'Later versions are installed over it in the same way, and your data stays. The app does not update itself.',
  download: 'Download Rojan {version} for Android',
  size: '{size} MB, from GitHub',
  'android.older':
    'The app is at version {version}. The website can be newer, so some of its pages may be missing there.',
  checksum: 'Checksum of the file ({name})',
  'android.web': 'Or install the website',
  'android.web.1': 'In Chrome, tap the menu with the three dots.',
  'android.web.2': 'Tap **Install and create shortcut**, and then **Install**.',

  computer: 'Computer',
  'computer.chrome': 'Chrome and Edge',
  'computer.chrome.1': 'Click the install icon in the address bar, if there is one.',
  'computer.chrome.2':
    'Otherwise, in the menu of Chrome: **Cast, save, and share**, and then **Install page as app…**. Edge has a similar entry in its menu under **Apps**.',
  'computer.safari': 'Safari on a Mac',
  'computer.safari.1': 'Click the share button in the toolbar, and choose **Add to Dock**.',
  'computer.safari.2': 'Confirm with **Add**.',
  'computer.data':
    'Rojan does not send your events anywhere, so every device has its own. You take them along with a backup.',

  'draw.share': 'Share',
  'draw.copy': 'Copy',
  'draw.add': 'Add to Home Screen',
  'draw.bookmark': 'Add Bookmark',
  'draw.webapp': 'Open as Web App',
  'draw.confirm': 'Add',
};
export type Texts = Record<keyof typeof en, string>;

const de: Texts = {
  title: 'Rojan installieren',
  lead: 'Lege Rojan auf den Home-Bildschirm oder zu deinen Programmen. Es öffnet sich dann wie eine App in einem eigenen Fenster und funktioniert ohne Verbindung. Es ist kostenlos und braucht kein Konto.',
  now: 'Jetzt installieren',
  installed: 'Du benutzt bereits die installierte App.',

  ios: 'iPhone und iPad',
  'ios.lead':
    'Im App Store gibt es nichts herunterzuladen. Du fügst diese Website zum Home-Bildschirm hinzu, und sie wird zur App.',
  'ios.1': 'Öffne diese Seite in Safari',
  'ios.1.more':
    'Wenn du aus Telegram, Instagram oder einer anderen App kommst, wähle dort im Menü zuerst **In Safari öffnen**.',
  'ios.2': 'Tippe auf die Teilen-Taste',
  'ios.2.more':
    'Das ist das Quadrat mit dem Pfeil nach oben. In neueren Versionen von iOS liegt sie hinter der Menü-Taste neben der Adresse: Tippe darauf und dann auf **Teilen**.',
  'ios.3': 'Wähle „Zum Home-Bildschirm“',
  'ios.3.more':
    'Scrolle in der Liste nach unten oder tippe auf **Mehr anzeigen**. Fehlt der Eintrag, tippe am Ende der Liste auf **Aktionen bearbeiten** und füge ihn hinzu.',
  'ios.4': 'Bestätige mit „Hinzufügen“',
  'ios.4.more':
    'Lass **Als Web-App öffnen** eingeschaltet, falls du es siehst. Öffne Rojan ab jetzt über sein Symbol.',
  'ios.data': 'Nimm deine Termine mit',
  'ios.data.1':
    'Die App auf dem Home-Bildschirm hat einen eigenen Speicher. Termine, die du in Safari eingetragen hast, sind dort nicht zu sehen.',
  'ios.data.2':
    'Speichere deshalb zuerst in Safari in den Einstellungen von Rojan eine Sicherung und stelle sie in der installierten App wieder her.',
  'ios.data.3':
    'Safari kann die Daten einer Website nach sieben Tagen ohne Besuch löschen. Die installierte App betrifft das nicht. Speichere trotzdem ab und zu eine Sicherung, und immer, bevor du das Symbol entfernst.',
  'ios.good': 'Gut zu wissen',
  'ios.good.1':
    'Benachrichtigungen gibt es ab iOS 16.4, nur in der installierten App und nur, solange sie geöffnet ist: Es gibt keinen Server, der sie schicken könnte. Erlaube sie in den Einstellungen von Rojan bei den Erinnerungen.',
  'ios.good.2':
    'Für eine Erinnerung, die immer kommt, teile den Termin aus Rojan mit dem Kalender deines iPhones.',
  'ios.good.3':
    'Sie aktualisiert sich selbst. Rojan sagt dir, wenn eine neue Version bereit ist, und ein Tipp übernimmt sie.',
  settings: 'Einstellungen öffnen',

  android: 'Android',
  'android.app': 'Die App für Android',
  'android.app.lead':
    'Sie kann mehr als die Website: Sie erinnert dich auch, wenn sie geschlossen ist, weckt zu Gebetszeiten, zeigt deinen Tag in einem Widget und liest die Kalender deines Handys. Sie darf das Internet nicht benutzen.',
  'android.app.1': 'Lade die Datei herunter und öffne sie.',
  'android.app.2':
    'Android fragt, ob dein Browser Apps installieren darf, weil diese nicht aus einem Store kommt. Erlaube es und tippe auf **Installieren**.',
  'android.app.3':
    'Spätere Versionen installierst du genauso darüber, deine Daten bleiben erhalten. Die App aktualisiert sich nicht selbst.',
  download: 'Rojan {version} für Android herunterladen',
  size: '{size} MB, von GitHub',
  'android.older':
    'Die App hat die Version {version}. Die Website kann neuer sein, deshalb fehlen dort vielleicht einige Seiten.',
  checksum: 'Prüfsumme der Datei ({name})',
  'android.web': 'Oder die Website installieren',
  'android.web.1': 'Tippe in Chrome auf das Dreipunkt-Menü.',
  'android.web.2':
    'Tippe auf **Installieren und Verknüpfung erstellen** und dann auf **Installieren**.',

  computer: 'Computer',
  'computer.chrome': 'Chrome und Edge',
  'computer.chrome.1': 'Klicke auf das Installieren-Symbol in der Adressleiste, falls es da ist.',
  'computer.chrome.2':
    'Sonst im Menü von Chrome: **Streamen, speichern und teilen** und dann **Seite als App installieren…**. Edge hat einen ähnlichen Eintrag im Menü unter **Apps**.',
  'computer.safari': 'Safari auf dem Mac',
  'computer.safari.1':
    'Klicke in der Symbolleiste auf die Teilen-Taste und wähle **Zum Dock hinzufügen**.',
  'computer.safari.2': 'Bestätige mit **Hinzufügen**.',
  'computer.data':
    'Rojan schickt deine Termine nirgendwohin, deshalb hat jedes Gerät seine eigenen. Mit einer Sicherung nimmst du sie mit.',

  'draw.share': 'Teilen',
  'draw.copy': 'Kopieren',
  'draw.add': 'Zum Home-Bildschirm',
  'draw.bookmark': 'Lesezeichen',
  'draw.webapp': 'Als Web-App öffnen',
  'draw.confirm': 'Hinzufügen',
};

/** The iPhone has no Persian menus, so its buttons keep their English names. */
const fa: Texts = {
  title: 'نصب روژان',
  lead: 'روژان را به صفحه اصلی گوشی یا میان برنامه‌های رایانه بیاورید. آن وقت مثل یک برنامه در پنجره خودش باز می‌شود و بدون اینترنت هم کار می‌کند. رایگان است و حساب کاربری نمی‌خواهد.',
  now: 'همین حالا نصب کن',
  installed: 'شما همین حالا از برنامه نصب‌شده استفاده می‌کنید.',

  ios: 'آیفون و آیپد',
  'ios.lead':
    'لازم نیست چیزی از اپ‌استور بگیرید. این وب‌سایت را به صفحه اصلی اضافه می‌کنید و همان برنامه می‌شود.',
  'ios.1': 'این صفحه را در سافاری باز کنید',
  'ios.1.more':
    'اگر از تلگرام، اینستاگرام یا برنامه دیگری به اینجا آمده‌اید، اول در منوی آن **Open in Safari** را انتخاب کنید.',
  'ios.2': 'روی دکمه هم‌رسانی بزنید',
  'ios.2.more':
    'مربعی است با یک پیکان رو به بالا. در نسخه‌های تازه‌تر iOS پشت دکمه منو در کنار نشانی است: روی آن بزنید و بعد روی **Share**.',
  'ios.3': 'گزینه «Add to Home Screen» را انتخاب کنید',
  'ios.3.more':
    'در فهرست پایین بروید یا روی **View More** بزنید. اگر این گزینه نبود، در پایان فهرست روی **Edit Actions** بزنید و آن را اضافه کنید.',
  'ios.4': 'با «Add» تأیید کنید',
  'ios.4.more':
    'اگر **Open as Web App** را می‌بینید، بگذارید روشن بماند. از این پس روژان را با نماد خودش باز کنید.',
  'ios.data': 'رویدادهایتان را همراه ببرید',
  'ios.data.1':
    'برنامه‌ای که روی صفحه اصلی است حافظه جداگانه‌ای دارد. رویدادهایی که در سافاری ثبت کرده‌اید در آن نیست.',
  'ios.data.2':
    'پس اول در سافاری، در تنظیمات روژان، یک نسخه پشتیبان ذخیره کنید و آن را در برنامه نصب‌شده بازیابی کنید.',
  'ios.data.3':
    'سافاری ممکن است داده‌های یک وب‌سایت را پس از هفت روز بی‌استفاده پاک کند. این موضوع شامل برنامه نصب‌شده نمی‌شود. با این حال گاهی نسخه پشتیبان بگیرید، و همیشه پیش از برداشتن نماد برنامه.',
  'ios.good': 'خوب است بدانید',
  'ios.good.1':
    'اعلان از iOS نسخه 16.4 به بعد کار می‌کند، فقط در برنامه نصب‌شده و فقط تا وقتی باز است؛ چون سروری نیست که آن را بفرستد. در تنظیمات روژان، بخش یادآوری‌ها، به آن اجازه بدهید.',
  'ios.good.2':
    'برای یادآوری‌ای که همیشه برسد، رویداد را از روژان با تقویم آیفون خود هم‌رسانی کنید.',
  'ios.good.3':
    'خودش به‌روز می‌شود. وقتی نسخه تازه آماده باشد روژان خبر می‌دهد و با یک ضربه اعمال می‌شود.',
  settings: 'باز کردن تنظیمات',

  android: 'اندروید',
  'android.app': 'برنامه اندروید',
  'android.app.lead':
    'از وب‌سایت بیشتر توانایی دارد: وقتی بسته است هم یادآوری می‌کند، در اوقات شرعی زنگ می‌زند، روز شما را در ابزارک نشان می‌دهد و تقویم‌های گوشی را می‌خواند. اجازه استفاده از اینترنت ندارد.',
  'android.app.1': 'فایل را دانلود و باز کنید.',
  'android.app.2':
    'چون این برنامه از فروشگاه نمی‌آید، اندروید می‌پرسد که آیا مرورگر شما اجازه نصب برنامه دارد. اجازه بدهید و روی **نصب** بزنید.',
  'android.app.3':
    'نسخه‌های بعدی را هم به همین شکل روی آن نصب می‌کنید و داده‌هایتان می‌ماند. برنامه خودش به‌روز نمی‌شود.',
  download: 'دانلود روژان {version} برای اندروید',
  size: '{size} مگابایت، از GitHub',
  'android.older':
    'نسخه برنامه {version} است. وب‌سایت می‌تواند تازه‌تر باشد و شاید بعضی صفحه‌هایش هنوز در برنامه نباشد.',
  checksum: 'کد بررسی درستی فایل ({name})',
  'android.web': 'یا وب‌سایت را نصب کنید',
  'android.web.1': 'در کروم روی منوی سه‌نقطه بزنید.',
  'android.web.2': 'روی **نصب و ایجاد میانبر** و بعد روی **نصب** بزنید.',

  computer: 'رایانه',
  'computer.chrome': 'کروم و اِج',
  'computer.chrome.1': 'اگر نماد نصب در نوار نشانی هست، روی آن کلیک کنید.',
  'computer.chrome.2':
    'وگرنه در منوی کروم: **Cast, save, and share** و بعد **Install page as app…**. اِج هم گزینه‌ای مانند آن در منو، زیر **Apps** دارد.',
  'computer.safari': 'سافاری روی مک',
  'computer.safari.1': 'در نوار ابزار روی دکمه هم‌رسانی کلیک کنید و **Add to Dock** را بزنید.',
  'computer.safari.2': 'با **Add** تأیید کنید.',
  'computer.data':
    'روژان رویدادهای شما را به جایی نمی‌فرستد، پس هر دستگاه رویدادهای خودش را دارد. با نسخه پشتیبان آنها را همراه می‌برید.',

  'draw.share': 'Share',
  'draw.copy': 'Copy',
  'draw.add': 'Add to Home Screen',
  'draw.bookmark': 'Add Bookmark',
  'draw.webapp': 'Open as Web App',
  'draw.confirm': 'Add',
};

export const TEXTS: Record<Locale, Texts> = { en, de, fa };
