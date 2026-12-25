import type { Locale } from '@rojan/localization';
import { ArrowLeft, ArrowRight, LayoutGrid } from 'lucide-react';
import {
  createContext,
  useContext,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useSubpage } from '../browser-state';
import { COMMON } from './common-texts';
import { useScience } from './use-science';
import { to } from '../pages/addresses';

/** A page that is divided into chapters, such as #science with #science/moon. */
export interface BookContent<Id extends string> {
  readonly view: 'science' | 'history';
  /** In the order in which they are read. */
  readonly chapters: readonly Id[];
  readonly content: Record<Id, () => ReactElement>;
  /** Small pictures for the overview; the title next to them says everything. */
  readonly pictures: Record<Id, ReactElement>;
  readonly texts: Record<Locale, Record<'title' | 'lead' | Id | `${Id}.about`, string>>;
}

const BookContext = createContext<BookContent<string> | null>(null);

/** An overview, or one of the chapters. */
export function Book<Id extends string>({ book }: { book: BookContent<Id> }) {
  const page = useSubpage();
  const { l10n, text } = useScience<'title' | 'lead' | Id | `${Id}.about`>(book.texts);
  const other = book.view === 'science' ? 'history' : 'science';
  const { text: common } = useScience(COMMON);
  const chapter = book.chapters.find((id) => id === page);
  if (chapter) {
    const Content: ComponentType = book.content[chapter];
    return (
      <BookContext value={book}>
        <Content />
      </BookContext>
    );
  }
  return (
    <div className="science">
      <header className="sky science-hero">
        <h1>{text('title')}</h1>
        <p className="lead">{text('lead')}</p>
      </header>
      <ol className="chapters">
        {book.chapters.map((id, i) => (
          <li key={id}>
            <a href={to(`${book.view}/${id}`, l10n.locale)}>
              <svg viewBox="0 0 240 120" className="sky" aria-hidden="true">
                {book.pictures[id]}
              </svg>
              <span className="chapter-number">{common('chapter', { n: i + 1 })}</span>
              <strong>{text(id)}</strong>
              <span>{text(`${id}.about`)}</span>
            </a>
          </li>
        ))}
      </ol>
      <p>
        <a href={to(other, l10n.locale)}>{l10n.text(`view.${other}`)}</a>
      </p>
    </div>
  );
}

/** The frame of a chapter: its title, sources, and the way to the others. */
export function Chapter(props: {
  id: string;
  lead: string;
  /** Shown below the lead, such as a result for today. */
  facts?: ReactNode;
  sources: ReactNode;
  children: ReactNode;
}) {
  const { id, lead, facts, sources, children } = props;
  const { view, chapters, texts } = useContext(BookContext)!;
  const { l10n, text: common } = useScience(COMMON);
  const { text } = useScience(texts);
  const index = chapters.indexOf(id);
  const previous = chapters[index - 1];
  const next = chapters[index + 1];
  const [Back, Forward] = l10n.locale === 'fa' ? [ArrowRight, ArrowLeft] : [ArrowLeft, ArrowRight];
  return (
    <article className="science">
      <header className="sky science-hero">
        <p>
          <a href={to(view, l10n.locale)}>{text('title')}</a> ·{' '}
          {common('chapter', { n: index + 1 })}
        </p>
        <h1>{text(id)}</h1>
        <p className="lead">{lead}</p>
        {facts}
      </header>
      {children}
      <section>
        <h2>{common('sources')}</h2>
        <div className="hint">{sources}</div>
      </section>
      <nav className="chapter-nav" aria-label={common('chapters')}>
        {previous && (
          <a className="button-like" href={to(`${view}/${previous}`, l10n.locale)}>
            <Back size={18} aria-hidden="true" />
            {common('previous', { title: text(previous) })}
          </a>
        )}
        <a className="button-like" href={to(view, l10n.locale)}>
          <LayoutGrid size={18} aria-hidden="true" />
          {common('overview')}
        </a>
        {next && (
          <a className="button" href={to(`${view}/${next}`, l10n.locale)}>
            {common('next', { title: text(next) })}
            <Forward size={18} aria-hidden="true" />
          </a>
        )}
      </nav>
    </article>
  );
}

/** The way to a result, for those who want to know it exactly. */
export function Workings({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="workings">
      <summary>{title}</summary>
      {children}
    </details>
  );
}
