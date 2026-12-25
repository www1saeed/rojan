import type { ReactElement } from 'react';
import type { ChapterId } from './chapters';

/** For the overview. */
export const PICTURES: Record<ChapterId, ReactElement> = {
  timeline: (
    <>
      <line x1="20" x2="220" y1="60" y2="60" className="thumb-line" />
      {[40, 104, 140, 160, 206].map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy="60"
          r={i === 4 ? 11 : 7}
          className={i % 2 ? 'thumb-earth' : 'thumb-sun'}
        />
      ))}
    </>
  ),
  zodiac: (
    <>
      <line x1="16" x2="224" y1="74" y2="74" className="thumb-line" />
      <polyline points="60,34 92,28 120,44 150,36 170,20" className="thumb-line" />
      {[
        [60, 34],
        [92, 28],
        [120, 44],
        [150, 36],
        [170, 20],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4" className="thumb-moon" />
      ))}
      <circle cx="120" cy="74" r="13" className="thumb-sun" />
    </>
  ),
  chinese: (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={24 + i * 40}
          y="62"
          width="36"
          height="30"
          rx="5"
          className={i === 3 ? 'thumb-sun' : 'thumb-block'}
        />
      ))}
      {[40, 84, 126, 198].map((x) => (
        <circle key={x} cx={x} cy="36" r="7" className="thumb-sun" />
      ))}
    </>
  ),
  easter: (
    <>
      <line x1="40" x2="200" y1="60" y2="60" className="thumb-line" />
      <circle cx="40" cy="60" r="12" className="thumb-sun" />
      <circle cx="118" cy="60" r="17" className="thumb-moon" />
      <rect x="184" y="44" width="32" height="32" rx="8" className="thumb-block" data-now="true" />
    </>
  ),
  lunar: (
    <>
      <path d="M128 22a40 40 0 1 0 28 66a34 34 0 1 1 -28 -66z" className="thumb-moon" />
    </>
  ),
  maya: (
    <>
      <circle cx="96" cy="60" r="40" className="thumb-line" fill="none" />
      <circle cx="96" cy="60" r="24" className="thumb-sun" />
      <circle cx="162" cy="60" r="26" className="thumb-line" fill="none" />
      <circle cx="162" cy="60" r="13" className="thumb-moon" />
    </>
  ),
};
