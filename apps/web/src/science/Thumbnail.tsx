import type { ReactElement } from 'react';
import type { ChapterId } from './chapters';

const PICTURES: Record<ChapterId, ReactElement> = {
  'new-year': (
    <>
      <circle cx="120" cy="60" r="42" className="thumb-line" />
      <circle cx="120" cy="60" r="13" className="thumb-sun" />
      <circle cx="120" cy="18" r="7" className="thumb-earth" />
    </>
  ),
  'leap-years': (
    <>
      <line x1="30" x2="210" y1="34" y2="34" className="thumb-line" />
      <line x1="30" x2="210" y1="34" y2="96" className="thumb-line" data-color="warm" />
      <circle cx="210" cy="34" r="7" className="thumb-earth" />
      <circle cx="210" cy="96" r="7" className="thumb-sun" />
    </>
  ),
  moon: (
    <>
      <circle cx="120" cy="60" r="38" className="thumb-dark" />
      <path d="M120 22A38 38 0 0 1 120 98A22 38 0 0 0 120 22Z" className="thumb-moon" />
    </>
  ),
  sun: (
    <>
      <rect y="78" width="240" height="42" className="thumb-dark" />
      <path d="M0 108C60 108 70 24 120 24S180 108 240 108" className="thumb-line" />
      <circle cx="120" cy="24" r="10" className="thumb-sun" />
      <circle cx="58" cy="78" r="5" className="thumb-earth" />
      <circle cx="182" cy="78" r="5" className="thumb-earth" />
    </>
  ),
  conversion: (
    <>
      {[24, 50, 76].map((y, row) =>
        [0, 1, 2].map((i) => (
          <rect
            key={i}
            x={14 + i * 74 - row * 9}
            y={y}
            width="70"
            height="18"
            rx="4"
            className="thumb-block"
            data-now={i === 1 || undefined}
          />
        )),
      )}
      <line x1="120" x2="120" y1="14" y2="106" className="thumb-line" data-color="warm" />
    </>
  ),
};

/** A small picture for the overview; the title next to it says everything. */
export function Thumbnail({ chapter }: { chapter: ChapterId }) {
  return (
    <svg viewBox="0 0 240 120" className="sky" aria-hidden="true">
      {PICTURES[chapter]}
    </svg>
  );
}
