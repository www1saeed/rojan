import type { DayNumber } from '@rojan/calendar-core';
import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { PlayButton } from '../PlayButton';
import { usePlayback } from '../use-playback';
import { useScience } from '../use-science';
import { illuminated, inTehran, lunationOf, moonElongation, phaseOf } from './model';
import { TEXTS } from './texts';

const SIZE = 360;
const CENTER = SIZE / 2;
const ORBIT = 118;
const STEP = 0.1;
/** The whole month passes in this time. */
const PLAY_MS = 15_000;
/** Steps of the phases that are drawn along the orbit. */
const STATIONS = [0, 45, 90, 135, 180, 225, 270, 315];

const place = (elongation: number, radius: number) => {
  const angle = (elongation * Math.PI) / 180;
  // The sun is on the left, and the moon goes round against the clock.
  return { x: CENTER - radius * Math.cos(angle), y: CENTER + radius * Math.sin(angle) };
};

/** The moon on its way around the earth, and how it looks from here. */
export function Phases({ today }: { today: DayNumber }) {
  const { text, decimal, moment } = useScience(TEXTS);
  const { start, length, age: ageToday } = useMemo(() => lunationOf(today), [today]);
  const [age, setAge] = useState(ageToday);
  const [playing, setPlaying] = usePlayback((elapsed) =>
    setAge((current) => (current + (elapsed / PLAY_MS) * length) % length),
  );
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const elongation = moonElongation(start + age);
  const phase = phaseOf(elongation);
  const moon = place(elongation, ORBIT);

  const drag = (event: PointerEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box || !dragging.current) return;
    const x = ((event.clientX - box.left) / box.width) * SIZE - CENTER;
    const y = ((event.clientY - box.top) / box.height) * SIZE - CENTER;
    const angle = (Math.atan2(y, -x) * 180) / Math.PI;
    const apart = (at: number) =>
      Math.abs(((moonElongation(start + at) - angle + 900) % 360) - 180);
    let best = 0;
    for (let at = 0; at < length; at += STEP) if (apart(at) < apart(best)) best = at;
    setAge(best);
  };
  const release = () => {
    dragging.current = false;
  };
  return (
    <div className="sky orbit">
      <svg
        ref={svg}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={text('orbitLabel')}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {[60, 100, 140, 180, 220, 260, 300].map((y) => (
          <path key={y} d={`M4 ${y}h22m-5 -4l5 4l-5 4`} className="ray" />
        ))}
        <text x="8" y="36" className="sunlight">
          {text('sunlight')}
        </text>
        <circle cx={CENTER} cy={CENTER} r={ORBIT} className="moon-path" />
        {STATIONS.map((station) => {
          const { x, y } = place(station, ORBIT);
          return (
            <g key={station} transform={`translate(${x} ${y})`} className="station">
              <circle r="6" className="moon-dark" />
              <path d="M0 -6A6 6 0 0 0 0 6Z" className="moon-light" />
            </g>
          );
        })}
        <g transform={`translate(${CENTER} ${CENTER})`}>
          <circle r="26" className="earth-day" />
          <path d="M0 -26A26 26 0 0 1 0 26Z" className="earth-night" />
        </g>
        <g
          className="earth"
          transform={`translate(${moon.x.toFixed(1)} ${moon.y.toFixed(1)})`}
          onPointerDown={(event) => {
            setPlaying(false);
            dragging.current = true;
            svg.current?.setPointerCapture(event.pointerId);
          }}
        >
          <circle r="28" className="grip" />
          <circle r="15" className="moon-dark" />
          <path d="M0 -15A15 15 0 0 0 0 15Z" className="moon-light" />
          <circle r="17" className="earth-ring" />
        </g>
      </svg>
      <div className="orbit-side">
        <div className="moon-now">
          <Disc elongation={elongation} label={text('discLabel', { phase: text(phase) })} />
          <p className="orbit-date">
            <strong>{text(phase)}</strong>
            <span>{moment(inTehran(start + age))}</span>
          </p>
        </div>
        <div className="orbit-controls">
          <PlayButton
            playing={playing}
            label={text(playing ? 'pause' : 'play')}
            onPlaying={setPlaying}
          />
          <input
            type="range"
            min={0}
            max={Math.floor(length * 10) / 10}
            step={STEP}
            value={age}
            aria-label={text('position')}
            aria-valuetext={`${decimal(age, 1)}, ${text(phase)}`}
            onChange={(e) => {
              setPlaying(false);
              setAge(Number(e.target.value));
            }}
          />
        </div>
        <dl className="readings">
          <div>
            <dt>{text('age')}</dt>
            <dd>{text('days', { n: decimal(age, 1) })}</dd>
          </div>
          <div>
            <dt>{text('lit')}</dt>
            <dd>{text('percent', { n: decimal(100 * illuminated(elongation), 0) })}</dd>
          </div>
          <div>
            <dt>{text('angle')}</dt>
            <dd>{decimal(elongation, 0)}°</dd>
          </div>
          <div>
            <dt>{text('seen')}</dt>
            <dd>{text(`${phase}.seen`)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

const RADIUS = 46;

/** From the north of the earth, the waxing moon is lit on the right. */
function Disc({ elongation, label }: { elongation: number; label: string }) {
  const waning = elongation > 180;
  const angle = waning ? 360 - elongation : elongation;
  // The edge of the light is half an ellipse.
  const width = (RADIUS * Math.abs(Math.cos((angle * Math.PI) / 180))).toFixed(2);
  const lit = `M0 ${-RADIUS}A${RADIUS} ${RADIUS} 0 0 1 0 ${RADIUS}A${width} ${RADIUS} 0 0 ${angle < 90 ? 0 : 1} 0 ${-RADIUS}Z`;
  return (
    <svg viewBox="-50 -50 100 100" role="img" aria-label={label} className="moon-disc">
      <circle r={RADIUS} className="moon-dark" />
      <path d={lit} className="moon-light" transform={waning ? 'scale(-1 1)' : undefined} />
      <circle r={RADIUS} className="moon-edge" />
    </svg>
  );
}
