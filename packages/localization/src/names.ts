import type { CalendarKind } from '@rojan/calendar-core';
import type { Locale } from './index';

const list = (names: string): readonly string[] => names.split('|');

export const MONTH_NAMES: Record<Locale, Record<CalendarKind, readonly string[]>> = {
  fa: {
    'solar-hijri': list('فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند'),
    gregorian: list('ژانویه|فوریه|مارس|آوریل|مه|ژوئن|ژوئیه|اوت|سپتامبر|اکتبر|نوامبر|دسامبر'),
    'lunar-hijri': list(
      'محرم|صفر|ربیع‌الاول|ربیع‌الثانی|جمادی‌الاول|جمادی‌الثانی|رجب|شعبان|رمضان|شوال|ذی‌القعده|ذی‌الحجه',
    ),
  },
  en: {
    'solar-hijri': list(
      'Farvardin|Ordibehesht|Khordad|Tir|Mordad|Shahrivar|Mehr|Aban|Azar|Dey|Bahman|Esfand',
    ),
    gregorian: list(
      'January|February|March|April|May|June|July|August|September|October|November|December',
    ),
    'lunar-hijri': list(
      'Muharram|Safar|Rabi’ I|Rabi’ II|Jumada I|Jumada II|Rajab|Sha’ban|Ramadan|Shawwal|Dhu al-Qa’da|Dhu al-Hijja',
    ),
  },
  de: {
    'solar-hijri': list(
      'Farwardin|Ordibehescht|Chordad|Tir|Mordad|Schahriwar|Mehr|Aban|Asar|Dey|Bahman|Esfand',
    ),
    gregorian: list(
      'Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember',
    ),
    'lunar-hijri': list(
      'Muharram|Safar|Rabi I|Rabi II|Dschumada I|Dschumada II|Radschab|Schaban|Ramadan|Schawwal|Dhu l-Qada|Dhu l-Hiddscha',
    ),
  },
};

/** Sunday first, matching Weekday. */
export const WEEKDAY_NAMES: Record<Locale, readonly string[]> = {
  fa: list('یکشنبه|دوشنبه|سه‌شنبه|چهارشنبه|پنجشنبه|جمعه|شنبه'),
  en: list('Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday'),
  de: list('Sonntag|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag'),
};

export const SHORT_WEEKDAY_NAMES: Record<Locale, readonly string[]> = {
  fa: list('ی|د|س|چ|پ|ج|ش'),
  en: list('Sun|Mon|Tue|Wed|Thu|Fri|Sat'),
  de: list('So|Mo|Di|Mi|Do|Fr|Sa'),
};
