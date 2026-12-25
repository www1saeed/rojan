import { ArrowLeft, ArrowRight, LayoutGrid } from 'lucide-react';
import type { ReactNode } from 'react';
import { CHAPTERS, type ChapterId } from './chapters';
import { COMMON } from './common-texts';
import { useScience } from './use-science';

/** The frame of a chapter: its title, sources, and the way to the others. */
export function Chapter(props: {
  id: ChapterId;
  lead: string;
  /** Shown below the lead, such as a result for today. */
  facts?: ReactNode;
  sources: string;
  children: ReactNode;
}) {
  const { id, lead, facts, sources, children } = props;
  const { l10n, text } = useScience(COMMON);
  const index = CHAPTERS.indexOf(id);
  const previous = CHAPTERS[index - 1];
  const next = CHAPTERS[index + 1];
  const [Back, Forward] = l10n.locale === 'fa' ? [ArrowRight, ArrowLeft] : [ArrowLeft, ArrowRight];
  return (
    <article className="science">
      <header className="sky science-hero">
        <p>
          <a href="#science">{text('title')}</a> · {text('chapter', { n: index + 1 })}
        </p>
        <h1>{text(id)}</h1>
        <p className="lead">{lead}</p>
        {facts}
      </header>
      {children}
      <section>
        <h2>{text('sources')}</h2>
        <p className="hint">{sources}</p>
      </section>
      <nav className="chapter-nav" aria-label={text('chapters')}>
        {previous && (
          <a className="button-like" href={`#science/${previous}`}>
            <Back size={18} aria-hidden="true" />
            {text('previous', { title: text(previous) })}
          </a>
        )}
        <a className="button-like" href="#science">
          <LayoutGrid size={18} aria-hidden="true" />
          {text('overview')}
        </a>
        {next && (
          <a className="button" href={`#science/${next}`}>
            {text('next', { title: text(next) })}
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
