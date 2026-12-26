import { titleOf } from '../people/titles';
import { CALENDAR_KINDS, type DayNumber } from '@rojan/calendar-core';
import { direction } from '@rojan/localization';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { engine, isRestDay, moveMonths } from '../calendar';
import { eventColor } from '../device-occurrence';
import { useApp, usePersonalEvents } from '../context';

export function MonthView() {
  const { l10n, l10nFor, settings, selected, today, select, occasions, category } = useApp();
  const { primary, weekStart } = settings;
  const { year, month } = engine.fromDayNumber(selected, primary);
  const weeks = engine.monthWeeks(primary, year, month, weekStart);
  const events = usePersonalEvents(weeks[0]![0]!, weeks.at(-1)![6]!);
  const secondary = CALENDAR_KINDS.filter((c) => c !== primary && settings.secondary.includes(c));

  const selectedButton = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  useEffect(() => {
    if (moveFocus.current) selectedButton.current?.focus();
    moveFocus.current = false;
  }, [selected]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const forward = direction(settings.locale) === 'rtl' ? -1 : 1;
    const targets: Record<string, () => DayNumber> = {
      ArrowRight: () => selected + forward,
      ArrowLeft: () => selected - forward,
      ArrowDown: () => selected + 7,
      ArrowUp: () => selected - 7,
      PageDown: () => moveMonths(selected, primary, 1),
      PageUp: () => moveMonths(selected, primary, -1),
    };
    const target = targets[event.key]?.();
    if (target === undefined) return;
    event.preventDefault();
    moveFocus.current = target !== selected;
    select(target);
  };

  return (
    <table
      className="month"
      role="grid"
      aria-label={l10n.monthAndYear({ calendar: primary, year, month })}
      onKeyDown={onKeyDown}
    >
      <thead>
        <tr>
          {weeks[0]!.map((day) => {
            const weekday = engine.weekday(day);
            return (
              <th key={day} scope="col" abbr={l10n.weekday(weekday)}>
                <span className="weekday-long">{l10n.weekday(weekday)}</span>
                <span className="weekday-short" aria-hidden="true">
                  {l10n.weekday(weekday, 'short')}
                </span>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={week[0]}>
            {week.map((day) => {
              const date = engine.fromDayNumber(day, primary);
              const found = occasions(day);
              const holiday = found.some(({ event }) => event.isHoliday);
              const titles = found.map(({ event }) => event.title[l10n.locale]);
              const own = events.filter((o) => o.firstDay <= day && o.lastDay >= day);
              const occasionLines = (isHoliday: boolean, color: string) =>
                found
                  .filter(({ event }) => event.isHoliday === isHoliday)
                  .map(({ event }) => ({
                    key: event.id,
                    title: event.title[l10n.locale],
                    color,
                    style: undefined,
                  }));
              // Two lines fit into a cell; the rest is summed up. Own events come before occasions
              // that are not holidays, because those are on most days.
              const lines = [
                ...occasionLines(true, 'holiday'),
                ...own.map((occurrence) => ({
                  key: `${occurrence.event.id}-${occurrence.step}`,
                  title: titleOf(l10n, occurrence),
                  color: category(occurrence.event.categoryId)?.color,
                  style: eventColor(occurrence),
                })),
                ...occasionLines(false, 'occasion'),
              ];
              const shown = lines.length > 2 ? lines.slice(0, 1) : lines;
              const label = [
                l10n.weekday(engine.weekday(day)),
                l10n.date(date),
                ...(holiday ? [l10n.text('day.holiday')] : []),
                ...titles,
                ...own.map((occurrence) => titleOf(l10n, occurrence)),
              ].join(l10n.text('list.separator'));
              return (
                <td key={day} aria-selected={day === selected}>
                  <button
                    type="button"
                    ref={day === selected ? selectedButton : undefined}
                    tabIndex={day === selected ? 0 : -1}
                    aria-current={day === today ? 'date' : undefined}
                    data-outside={date.month !== month || undefined}
                    data-red={holiday || isRestDay(day, primary) || undefined}
                    data-holiday={holiday || undefined}
                    // The cell cuts long titles off.
                    data-tip={lines.map(({ title }) => title).join('\n') || undefined}
                    onClick={() => select(day)}
                  >
                    <span className="visually-hidden">{label}</span>
                    <span className="day-primary" aria-hidden="true">
                      {l10n.number(date.day)}
                    </span>
                    <span className="day-secondary" aria-hidden="true">
                      {secondary.map((calendar) => (
                        <span key={calendar} data-calendar={calendar}>
                          {l10nFor(calendar).number(engine.fromDayNumber(day, calendar).day)}
                        </span>
                      ))}
                    </span>
                    <span className="day-lines" aria-hidden="true">
                      {shown.map(({ key, title, color, style }) => (
                        <span key={key} data-color={color ?? 'none'} style={style}>
                          <bdi>{title}</bdi>
                        </span>
                      ))}
                      {lines.length > shown.length && (
                        <span className="day-more">
                          {l10n.text('event.more', { count: lines.length - shown.length })}
                        </span>
                      )}
                    </span>
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
