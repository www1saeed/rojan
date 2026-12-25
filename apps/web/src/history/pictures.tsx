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
};
