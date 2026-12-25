import type { DayNumber } from '@rojan/calendar-core';
import { Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { engine } from '../../calendar';
import { newYearDay, sunOn } from './model';
import { useScience } from '../use-science';
import { TEXTS } from './texts';

const SIZE = 440;
const CENTER = SIZE / 2;
/** Length of an astronomical unit in the drawing. */
const UNIT = 138;
const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
/** The whole year passes in this time. */
const PLAY_MS = 24_000;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
/** The new year is at the top, and the earth goes round against the clock. */
const place = (longitude: number, radius: number) => ({
  x: CENTER - radius * Math.sin(radians(longitude)),
  y: CENTER - radius * Math.cos(radians(longitude)),
});
const path = (points: readonly { x: number; y: number }[]) =>
  points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

const STARS = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 157.3 + 31) % SIZE,
  y: (i * 263.9 + (i % 7) * 41) % SIZE,
  r: 0.5 + (i % 4) * 0.25,
}));

export function Orbit({ today }: { today: DayNumber }) {
  const { l10n, text, decimal, solar, gregorian } = useScience(TEXTS);
  const { year } = engine.fromDayNumber(today, 'solar-hijri');
  const first = newYearDay(year);
  const length = newYearDay(year + 1) - first;
  const [index, setIndex] = useState(today - first);
  const [playing, setPlaying] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last: number | undefined;
    let position = 0;
    const step = (now: number) => {
      position += ((now - (last ?? now)) / PLAY_MS) * length;
      last = now;
      const whole = Math.floor(position);
      if (whole > 0) {
        position -= whole;
        setIndex((current) => (current + whole) % length);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, length]);

  const orbit = useMemo(() => {
    const days = Array.from({ length: length + 1 }, (_, i) => sunOn(first + i));
    const points = days.map(({ longitude, distance }) => place(longitude, distance * UNIT));
    const months = Array.from({ length: 12 }, (_, i) => {
      const start = engine.toDayNumber({ calendar: 'solar-hijri', year, month: i + 1, day: 1 });
      const from = start - first;
      const to = from + engine.monthLength('solar-hijri', year, i + 1);
      const middle = days[Math.floor((from + to) / 2)]!;
      return { from, to, label: place(middle.longitude, UNIT + 42) };
    });
    const by = (compare: (a: number, b: number) => boolean) =>
      days.reduce((best, day) => (compare(day.distance, best.distance) ? day : best));
    return { days, points, months, near: by((a, b) => a < b), far: by((a, b) => a > b) };
  }, [first, length, year]);

  const day = first + index;
  const sun = orbit.days[index]!;
  const earth = orbit.points[index]!;
  const month = engine.fromDayNumber(day, 'solar-hijri').month;

  const drag = (event: PointerEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box || !dragging.current) return;
    const x = ((event.clientX - box.left) / box.width) * SIZE - CENTER;
    const y = ((event.clientY - box.top) / box.height) * SIZE - CENTER;
    const angle = ((Math.atan2(-x, -y) * 180) / Math.PI + 360) % 360;
    const apart = (value: number) => Math.abs(((value - angle + 540) % 360) - 180);
    let best = 0;
    for (let i = 1; i < length; i += 1) {
      if (apart(orbit.days[i]!.longitude) < apart(orbit.days[best]!.longitude)) best = i;
    }
    setIndex(best);
  };

  const hours = Math.floor(sun.daylight / 60);
  return (
    <div className="sky orbit">
      <svg
        ref={svg}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={text('orbitLabel')}
        onPointerMove={drag}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <defs>
          <radialGradient id="science-sun">
            <stop offset="0" stopColor="#fff3c4" />
            <stop offset="0.35" stopColor="#ffc93c" />
            <stop offset="0.5" stopColor="#ff9f1c" stopOpacity="0.45" />
            <stop offset="1" stopColor="#ff9f1c" stopOpacity="0" />
          </radialGradient>
        </defs>
        {STARS.map((star, i) => (
          <circle key={i} cx={star.x} cy={star.y} r={star.r} className="star" />
        ))}
        {[0, 90, 180, 270].map((longitude) => {
          const end = place(longitude, UNIT - 8);
          return (
            <line key={longitude} x1={CENTER} y1={CENTER} x2={end.x} y2={end.y} className="spoke" />
          );
        })}
        {SEASONS.map((season, i) => {
          const { x, y } = place(45 + 90 * i, UNIT * 0.62);
          return (
            <text key={season} x={x} y={y} className="season">
              {text(season)}
            </text>
          );
        })}
        {orbit.months.map(({ from, to, label }, i) => (
          <g key={from} data-now={i + 1 === month || undefined} className="orbit-month">
            {/* A gap of one day separates the months. */}
            <path d={path(orbit.points.slice(from, to))} data-season={SEASONS[Math.floor(i / 3)]} />
            <text x={label.x} y={label.y}>
              {l10n.monthName('solar-hijri', i + 1)}
            </text>
          </g>
        ))}
        {(['near', 'far'] as const).map((key) => {
          const at = orbit[key];
          const dot = place(at.longitude, at.distance * UNIT - 9);
          const label = place(at.longitude, UNIT - 22);
          return (
            <g key={key} className="apsis" data-side={key}>
              <circle cx={dot.x} cy={dot.y} r="2.5" />
              <text x={label.x} y={label.y}>
                {text(key)}
              </text>
            </g>
          );
        })}
        <circle cx={CENTER} cy={CENTER} r="44" fill="url(#science-sun)" />
        <g
          className="earth"
          transform={`translate(${earth.x.toFixed(1)} ${earth.y.toFixed(1)})`}
          onPointerDown={(event) => {
            setPlaying(false);
            dragging.current = true;
            svg.current?.setPointerCapture(event.pointerId);
          }}
        >
          <circle r="24" className="grip" />
          <g transform={`rotate(${(-sun.longitude).toFixed(1)})`}>
            <circle r="11" className="earth-day" />
            <path d="M-11 0A11 11 0 0 1 11 0Z" className="earth-night" />
          </g>
          <circle r="13" className="earth-ring" />
        </g>
      </svg>
      <div className="orbit-side">
        <p className="orbit-date">
          <strong>{solar(day)}</strong>
          <span>{gregorian(day)}</span>
        </p>
        <div className="orbit-controls">
          <button type="button" onClick={() => setPlaying(!playing)}>
            {playing ? (
              <Pause size={18} aria-hidden="true" />
            ) : (
              <Play size={18} aria-hidden="true" />
            )}
            {text(playing ? 'pause' : 'play')}
          </button>
          <input
            type="range"
            min={1}
            max={length}
            value={index + 1}
            aria-label={text('day')}
            aria-valuetext={solar(day)}
            onChange={(e) => {
              setPlaying(false);
              setIndex(Number(e.target.value) - 1);
            }}
          />
        </div>
        <dl className="readings">
          <div>
            <dt>{text('longitude')}</dt>
            <dd>{decimal(sun.longitude, 0)}°</dd>
          </div>
          <div>
            <dt>{text('distance')}</dt>
            <dd>{text('millionKm', { n: decimal(sun.millionKm, 1) })}</dd>
          </div>
          <div>
            <dt>{text('speed')}</dt>
            <dd>{text('kms', { n: decimal(sun.speed, 2) })}</dd>
          </div>
          <div>
            <dt>{text('daylight')}</dt>
            <dd>{text('hours', { h: hours, m: sun.daylight - 60 * hours })}</dd>
          </div>
        </dl>
        <figure>
          <Globe declination={sun.declination} label={text('globeLabel')} />
          <figcaption>{text('globe')}</figcaption>
        </figure>
      </div>
    </div>
  );
}

const TEHRAN = 35.7;
const RADIUS = 52;

/** Seen at a right angle to the sunlight, a circle of latitude is a straight line. */
function Globe({ declination, label }: { declination: number; label: string }) {
  const height = RADIUS * Math.sin(radians(TEHRAN));
  const half = RADIUS * Math.cos(radians(TEHRAN));
  // In the turned drawing, the edge of the light crosses the line here.
  const edge = height * Math.tan(radians(declination));
  return (
    <svg viewBox="0 0 160 136" role="img" aria-label={label} className="globe">
      {[28, 48, 68, 88, 108].map((y) => (
        <path key={y} d={`M2 ${y}h16m-4 -3l4 3l-4 3`} className="ray" />
      ))}
      <g transform="translate(90 68)">
        <circle r={RADIUS} className="earth-day" />
        <path d={`M0 ${-RADIUS}A${RADIUS} ${RADIUS} 0 0 1 0 ${RADIUS}Z`} className="earth-night" />
        <g transform={`rotate(${-declination})`}>
          <line y1={-RADIUS - 11} y2={RADIUS + 11} className="axis" />
          <line x1={-half} x2={half} className="equator" />
          <line x1={-half} x2={edge} y1={-height} y2={-height} className="latitude-day" />
          <line x1={edge} x2={half} y1={-height} y2={-height} className="latitude-night" />
        </g>
      </g>
    </svg>
  );
}
