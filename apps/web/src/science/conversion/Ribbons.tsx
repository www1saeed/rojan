import { CALENDAR_KINDS, type DayNumber } from '@rojan/calendar-core';
import { useRef, type PointerEvent } from 'react';
import { clampDay, engine } from '../../calendar';
import { useApp } from '../../context';
import { useScience, useWidth } from '../use-science';
import { monthsBetween } from './model';
import { TEXTS } from './texts';

/** Width of a day; a month is then wide enough for its name. */
const DAY = 6;
const TOP = 50;
const ROW = 62;

/** The three calendars as ribbons of months. The chosen day stays in the middle. */
export function Ribbons({ day, onDay }: { day: DayNumber; onDay: (day: DayNumber) => void }) {
  const { settings } = useApp();
  const { l10n, text, label } = useScience(TEXTS);
  const [ref, width] = useWidth<HTMLDivElement>();
  const grip = useRef<{ x: number; day: DayNumber } | null>(null);
  const middle = width / 2;
  const half = Math.ceil(middle / DAY);
  const calendars = [...CALENDAR_KINDS].sort(
    (a, b) => Number(b === settings.primary) - Number(a === settings.primary),
  );
  const x = (at: DayNumber) => middle + (at - day - 0.5) * DAY;
  const height = TOP + calendars.length * ROW;

  const drag = (event: PointerEvent) => {
    if (!grip.current) return;
    onDay(clampDay(grip.current.day - Math.round((event.clientX - grip.current.x) / DAY)));
  };
  const release = () => {
    grip.current = null;
  };
  return (
    <div ref={ref} dir="ltr">
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width || 1} ${height}`}
        role="img"
        aria-label={text('ribbonLabel')}
        className="ribbon"
        onPointerDown={(event) => {
          grip.current = { x: event.clientX, day };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <text x={middle} y="18" className="ribbon-number">
          {l10n.number(day)}
        </text>
        {calendars.map((calendar, row) => {
          const today = engine.fromDayNumber(day, calendar);
          return (
            <g key={calendar} transform={`translate(0 ${TOP + row * ROW})`}>
              {monthsBetween(day - half, day + half, calendar).map(({ date, start, length }) => {
                const left = Math.max(0, x(start));
                const right = Math.min(width, x(start + length));
                const now = date.year === today.year && date.month === today.month;
                const name = l10n.monthName(calendar, date.month);
                const room = name.length * 7.5 + 6;
                // The name makes way for the line of the chosen day.
                const crossed = left + 2 < middle && middle < left + 8 + room;
                const at = crossed ? middle + 8 : left + 8;
                const fits = at + room < right;
                return (
                  <g key={start} data-now={now || undefined}>
                    <rect x={left + 1} width={Math.max(0, right - left - 2)} height="26" rx="5" />
                    {fits && (
                      <text x={at} y="18">
                        {label(name)}
                      </text>
                    )}
                  </g>
                );
              })}
              <text x={Math.min(Math.max(middle, 0), width)} y="43" className="ribbon-day">
                {label(
                  `${l10n.text(`calendar.${calendar}`)}${l10n.text('list.separator')}${l10n.dayAndMonth(today)}`,
                )}
              </text>
            </g>
          );
        })}
        {calendars.map((calendar, row) => (
          <g key={calendar} transform={`translate(${middle} ${TOP + row * ROW})`}>
            <line y1={row ? -10 : -24} y2="26" className="ribbon-cursor" />
            <circle cy="26" r="4" className="ribbon-dot" />
          </g>
        ))}
      </svg>
    </div>
  );
}
