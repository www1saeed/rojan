import type { Locale } from '@rojan/localization';

const en = {
  title: 'Backup',
  fasts: 'Days in the Ramadan diary',
  last: 'Last backup: {date}',
  auto: 'Automatic backup',
  autoHint:
    'You choose a folder. Rojan then writes a backup there whenever something has changed and keeps those of the last seven days with changes. The files are not encrypted.',
  autoLost:
    'If the phone is lost, so is a folder on it. A folder that another app copies to a computer or a cloud is safer.',
  choose: 'Choose a folder',
  other: 'Other folder',
  folder: 'Backups go to the folder “{name}”.',
  stop: 'Turn off',
  stopped: 'Turned off. The files stay in the folder.',
  failed:
    'The last automatic backup did not work. Perhaps the folder is gone or full. Choose it again, or another one.',
  notChosen: 'This folder cannot be used. Choose another one.',
  notice: 'Your last backup is long ago, and much has changed since.',
  paused:
    'Some entries cannot be read, so Rojan writes no automatic backups for now. The older ones stay as they are.',
  noticeNever:
    'As far as Rojan knows, your entries exist only on this device. A backup would protect them.',
  open: 'To the backup',
  later: 'Remind me in a month',
};
export type BackupText = keyof typeof en;

export const TEXTS: Record<Locale, Record<BackupText, string>> = {
  en,
  de: {
    title: 'Sicherung',
    fasts: 'Tage im Ramadan-Tagebuch',
    last: 'Letzte Sicherung: {date}',
    auto: 'Automatische Sicherung',
    autoHint:
      'Du wählst einen Ordner. Rojan legt dort eine Sicherung ab, sobald sich etwas geändert hat, und behält die der letzten sieben Tage mit Änderungen. Die Dateien sind nicht verschlüsselt.',
    autoLost:
      'Geht das Handy verloren, ist auch ein Ordner darauf weg. Sicherer ist ein Ordner, den eine andere App auf einen Computer oder in eine Cloud kopiert.',
    choose: 'Ordner wählen',
    other: 'Anderer Ordner',
    folder: 'Die Sicherungen kommen in den Ordner „{name}“.',
    stop: 'Ausschalten',
    stopped: 'Ausgeschaltet. Die Dateien bleiben im Ordner.',
    failed:
      'Die letzte automatische Sicherung hat nicht geklappt. Vielleicht ist der Ordner weg oder voll. Wähle ihn noch einmal oder einen anderen.',
    notChosen: 'Dieser Ordner lässt sich nicht verwenden. Wähle einen anderen.',
    notice: 'Deine letzte Sicherung ist lange her, und seitdem hat sich viel geändert.',
    paused:
      'Manche Einträge lassen sich nicht lesen. Rojan legt deshalb zurzeit keine automatische Sicherung ab. Die älteren bleiben, wie sie sind.',
    noticeNever:
      'Soweit Rojan weiß, gibt es deine Einträge nur auf diesem Gerät. Eine Sicherung würde sie schützen.',
    open: 'Zur Sicherung',
    later: 'In einem Monat erinnern',
  },
  fa: {
    title: 'پشتیبان‌گیری',
    fasts: 'روزهای دفتر روزه',
    last: 'آخرین پشتیبان: {date}',
    auto: 'پشتیبان‌گیری خودکار',
    autoHint:
      'یک پوشه انتخاب می‌کنید. روژان هر وقت چیزی تغییر کرده باشد، آنجا پشتیبان می‌گذارد و پشتیبان‌های هفت روز آخرِ دارای تغییر را نگه می‌دارد. فایل‌ها رمزگذاری نمی‌شوند.',
    autoLost:
      'اگر گوشی گم شود، پوشه‌ی روی آن هم از دست می‌رود. پوشه‌ای که برنامه‌ی دیگری آن را در رایانه یا فضای ابری کپی می‌کند، امن‌تر است.',
    choose: 'انتخاب پوشه',
    other: 'پوشه‌ی دیگر',
    folder: 'پشتیبان‌ها در پوشه‌ی «{name}» ذخیره می‌شوند.',
    stop: 'خاموش کردن',
    stopped: 'خاموش شد. فایل‌ها در پوشه می‌مانند.',
    failed:
      'آخرین پشتیبان‌گیری خودکار انجام نشد. شاید پوشه حذف شده یا پر است. دوباره آن را یا پوشه‌ی دیگری را انتخاب کنید.',
    notChosen: 'از این پوشه نمی‌توان استفاده کرد. پوشه‌ی دیگری انتخاب کنید.',
    notice: 'از آخرین پشتیبان شما مدت زیادی گذشته و از آن زمان چیزهای زیادی تغییر کرده است.',
    paused:
      'بعضی از داده‌ها خوانده نمی‌شوند، برای همین روژان فعلاً پشتیبان خودکار نمی‌گذارد. پشتیبان‌های قبلی دست‌نخورده می‌مانند.',
    noticeNever:
      'تا جایی که روژان می‌داند، داده‌های شما فقط روی این دستگاه است. یک پشتیبان از آن‌ها محافظت می‌کند.',
    open: 'رفتن به پشتیبان‌گیری',
    later: 'یک ماه دیگر یادآوری کن',
  },
};
