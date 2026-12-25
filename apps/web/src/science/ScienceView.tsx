import type { ReactElement } from 'react';
import { useSubpage } from '../browser-state';
import { CHAPTERS, type ChapterId } from './chapters';
import { COMMON } from './common-texts';
import { ConversionChapter } from './conversion/ConversionChapter';
import { LeapYearsChapter } from './leap-years/LeapYearsChapter';
import { MoonChapter } from './moon/MoonChapter';
import { NewYearChapter } from './new-year/NewYearChapter';
import './science.css';
import { SunChapter } from './sun/SunChapter';
import { Thumbnail } from './Thumbnail';
import { useScience } from './use-science';

const CONTENT: Record<ChapterId, () => ReactElement> = {
  'new-year': NewYearChapter,
  'leap-years': LeapYearsChapter,
  moon: MoonChapter,
  conversion: ConversionChapter,
  sun: SunChapter,
};

/** Explains how the calendar is calculated: an overview, or one of its chapters. */
export default function ScienceView() {
  const page = useSubpage();
  const { text } = useScience(COMMON);
  const chapter = CHAPTERS.find((id) => id === page);
  if (chapter) {
    const Content = CONTENT[chapter];
    return <Content />;
  }
  return (
    <div className="science">
      <header className="sky science-hero">
        <h1>{text('title')}</h1>
        <p className="lead">{text('lead')}</p>
      </header>
      <ol className="chapters">
        {CHAPTERS.map((id, i) => (
          <li key={id}>
            <a href={`#science/${id}`}>
              <Thumbnail chapter={id} />
              <span className="chapter-number">{text('chapter', { n: i + 1 })}</span>
              <strong>{text(id)}</strong>
              <span>{text(`${id}.about`)}</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
