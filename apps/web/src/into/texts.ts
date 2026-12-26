import type { Locale } from '@rojan/localization';

const en = {
  title: 'Text from another app',
  found: 'Found in the text: {when}',
  none: 'No date was found in the text. You can choose one in the form.',
  hint: 'Nothing is stored yet. You check everything in the form first.',
  event: 'As an event',
  task: 'As a task',
};

export const TEXTS: Record<Locale, Record<keyof typeof en, string>> = {
  en,
  de: {
    title: 'Text aus einer anderen App',
    found: 'Im Text gefunden: {when}',
    none: 'Im Text wurde kein Datum gefunden. Du kannst es im Formular wählen.',
    hint: 'Noch ist nichts gespeichert. Du prüfst zuerst alles im Formular.',
    event: 'Als Termin',
    task: 'Als Aufgabe',
  },
  fa: {
    title: 'متن از برنامه‌ی دیگر',
    found: 'در متن پیدا شد: {when}',
    none: 'در متن تاریخی پیدا نشد. می‌توانید در فرم تاریخ را انتخاب کنید.',
    hint: 'هنوز چیزی ذخیره نشده است. اول همه‌چیز را در فرم بررسی می‌کنید.',
    event: 'به‌عنوان رویداد',
    task: 'به‌عنوان کار',
  },
};
