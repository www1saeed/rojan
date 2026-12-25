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
};
