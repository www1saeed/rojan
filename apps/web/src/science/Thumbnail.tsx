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
};

/** A small picture for the overview; the title next to it says everything. */
export function Thumbnail({ chapter }: { chapter: ChapterId }) {
  return (
    <svg viewBox="0 0 240 120" className="sky" aria-hidden="true">
      {PICTURES[chapter]}
    </svg>
  );
}
