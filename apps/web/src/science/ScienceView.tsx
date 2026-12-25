import { Book, type BookContent } from './Book';
import { CHAPTERS, type ChapterId } from './chapters';
import { ConversionChapter } from './conversion/ConversionChapter';
import { LeapYearsChapter } from './leap-years/LeapYearsChapter';
import { MoonChapter } from './moon/MoonChapter';
import { NewYearChapter } from './new-year/NewYearChapter';
import { SunChapter } from './sun/SunChapter';
import { PICTURES } from './pictures';
import './sky.css';
import './science.css';
import { BOOK } from './texts';

const SCIENCE: BookContent<ChapterId> = {
  view: 'science',
  chapters: CHAPTERS,
  content: {
    'new-year': NewYearChapter,
    'leap-years': LeapYearsChapter,
    moon: MoonChapter,
    conversion: ConversionChapter,
    sun: SunChapter,
  },
  pictures: PICTURES,
  texts: BOOK,
};

/** Explains how the calendar is calculated. */
export default function ScienceView() {
  return <Book book={SCIENCE} />;
}
