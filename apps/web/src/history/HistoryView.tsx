import { Book, type BookContent } from '../science/Book';
import '../science/science.css';
import { CHAPTERS, type ChapterId } from './chapters';
import './history.css';
import { PICTURES } from './pictures';
import { BOOK } from './texts';
import { TimelineChapter } from './timeline/TimelineChapter';
import { ZodiacChapter } from './zodiac/ZodiacChapter';
const HISTORY: BookContent<ChapterId> = {
  view: 'history',
  chapters: CHAPTERS,
  content: { timeline: TimelineChapter, zodiac: ZodiacChapter },
  pictures: PICTURES,
  texts: BOOK,
};

/** Tells where the calendars come from. */
export default function HistoryView() {
  return <Book book={HISTORY} />;
}
