import type { DayNumber } from '@rojan/calendar-core';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { engine } from '../calendar';
import { useApp } from '../context';
import type { NewYear } from './model';
import { SCIENCE_TEXTS, type ScienceTexts } from './texts';

const two = (value: number) => String(value).padStart(2, '0');

/** Texts, numbers and dates of this page. */
export function useScience() {
  const { l10n, l10nFor } = useApp();
  const texts = SCIENCE_TEXTS[l10n.locale];
  const separator = { fa: '٫', de: ',', en: '.' }[l10n.locale];
  const clock = (minute: number) =>
    l10n.number(`${two(Math.floor(minute / 60))}:${two(minute % 60)}`);
  const gregorian = (day: DayNumber) =>
    l10nFor('gregorian').date(engine.fromDayNumber(day, 'gregorian'));
  return {
    l10n,
    /** Values that are texts keep their digits, because gregorian dates have their own. */
    text: (key: keyof ScienceTexts, values: Record<string, number | string> = {}) =>
      l10n.number(texts[key]).replace(/\{(\w+)\}/g, (match, name: string) => {
        const value = values[name] ?? match;
        return typeof value === 'number' ? l10n.number(value) : value;
      }),
    /** Day and time of an equinox. */
    moment: ({ day, minute }: NewYear['equinox']) =>
      `${gregorian(day)}${l10n.text('list.separator')}${clock(minute)}`,
    decimal: (value: number, digits: number) =>
      l10n.number(value.toFixed(digits).replace('.', separator)),
    clock,
    gregorian,
    solar: (day: DayNumber) => l10n.dayAndMonth(engine.fromDayNumber(day, 'solar-hijri')),
  };
}

/** Width of an element, so that text in a drawing keeps its size on every screen. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  const measure = useCallback(() => setWidth(Math.round(ref.current?.clientWidth ?? 0)), []);
  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [measure]);
  return [ref, width] as const;
}
