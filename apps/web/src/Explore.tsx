import { platform } from '@platform';
import {
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Calendar1,
  Gift,
  Hourglass,
  Info,
  Leaf,
  MonitorSmartphone,
  MoonStar,
  Rss,
} from 'lucide-react';
import type { ReactElement } from 'react';
import type { Locale } from '@rojan/localization';
import { useApp } from './context';
import './explore.css';
import { CHAPTERS as HISTORY } from './history/chapters';
import { PICTURES as HISTORY_PICTURES } from './history/pictures';
import { BOOK as HISTORY_TEXTS } from './history/texts';
import { CHAPTERS as SCIENCE } from './science/chapters';
import { PICTURES as SCIENCE_PICTURES } from './science/pictures';
import './science/sky.css';
import { BOOK as SCIENCE_TEXTS } from './science/texts';
import { to } from './pages/addresses';
import { wantedYear } from './year/model';

/** Leads from the calendar to the pages that explain it. Their contents are loaded only there. */
export function Explore() {
  const { l10n, today, settings } = useApp();
  const Forward = l10n.locale === 'fa' ? ArrowLeft : ArrowRight;
  const year = wantedYear(today);
  return (
    <section className="explore" aria-labelledby="explore-title">
      <header>
        <h2 id="explore-title">{l10n.text('explore.title')}</h2>
        <p>{l10n.text('explore.lead')}</p>
      </header>
      <BookCard
        view="science"
        chapters={SCIENCE}
        texts={SCIENCE_TEXTS}
        picture={SCIENCE_PICTURES['new-year']}
      />
      <BookCard
        view="history"
        chapters={HISTORY}
        texts={HISTORY_TEXTS}
        picture={HISTORY_PICTURES.zodiac}
      />
      <a className="explore-about" href={to(`calendar/${year}`, l10n.locale)}>
        <Calendar1 size={24} aria-hidden="true" />
        <span>
          <strong>
            {l10n.text('view.calendar')} {l10n.number(year)}
          </strong>
          {l10n.text('explore.calendar')}
        </span>
        <Forward size={20} aria-hidden="true" />
      </a>
      <a className="explore-about" href={to('nowruz', l10n.locale)}>
        <Leaf size={24} aria-hidden="true" />
        <span>
          <strong>{l10n.text('view.nowruz')}</strong>
          {l10n.text('explore.nowruz')}
        </span>
        <Forward size={20} aria-hidden="true" />
      </a>
      {settings.ramadan && (
        <a className="explore-about" href={to('ramadan', l10n.locale)}>
          <MoonStar size={24} aria-hidden="true" />
          <span>
            <strong>{l10n.text('view.ramadan')}</strong>
            {l10n.text('explore.ramadan')}
          </span>
          <Forward size={20} aria-hidden="true" />
        </a>
      )}
      <a className="explore-about" href={to('converter', l10n.locale)}>
        <ArrowLeftRight size={24} aria-hidden="true" />
        <span>
          <strong>{l10n.text('view.converter')}</strong>
          {l10n.text('explore.converter')}
        </span>
        <Forward size={20} aria-hidden="true" />
      </a>
      <a className="explore-about" href={to('age', l10n.locale)}>
        <Hourglass size={24} aria-hidden="true" />
        <span>
          <strong>{l10n.text('view.age')}</strong>
          {l10n.text('explore.age')}
        </span>
        <Forward size={20} aria-hidden="true" />
      </a>
      <a className="explore-about" href={to('cards', l10n.locale)}>
        <Gift size={24} aria-hidden="true" />
        <span>
          <strong>{l10n.text('view.cards')}</strong>
          {l10n.text('explore.cards')}
        </span>
        <Forward size={20} aria-hidden="true" />
      </a>
      <a className="explore-about" href={to('subscribe', l10n.locale)}>
        <Rss size={24} aria-hidden="true" />
        <span>
          <strong>{l10n.text('view.subscribe')}</strong>
          {l10n.text('explore.subscribe')}
        </span>
        <Forward size={20} aria-hidden="true" />
      </a>
      {platform.install && (
        <a className="explore-about" href={to('install', l10n.locale)}>
          <MonitorSmartphone size={24} aria-hidden="true" />
          <span>
            <strong>{l10n.text('view.install')}</strong>
            {l10n.text('explore.install')}
          </span>
          <Forward size={20} aria-hidden="true" />
        </a>
      )}
      <a className="explore-about" href={to('about', l10n.locale)}>
        <Info size={24} aria-hidden="true" />
        <span>
          <strong>{l10n.text('view.about')}</strong>
          {l10n.text('explore.about')}
        </span>
        <Forward size={20} aria-hidden="true" />
      </a>
    </section>
  );
}

function BookCard<Id extends string>(props: {
  view: 'science' | 'history';
  chapters: readonly Id[];
  texts: Record<Locale, Record<Id | 'title' | 'lead', string>>;
  picture: ReactElement;
}) {
  const { view, chapters, texts, picture } = props;
  const { l10n } = useApp();
  const text = (key: Id | 'title' | 'lead') => l10n.number(texts[l10n.locale][key]);
  const Forward = l10n.locale === 'fa' ? ArrowLeft : ArrowRight;
  return (
    <article className="sky explore-book">
      <svg viewBox="0 0 240 120" aria-hidden="true">
        {picture}
      </svg>
      <h3>
        <a href={to(view, l10n.locale)}>{text('title')}</a>
      </h3>
      <p>{text('lead')}</p>
      <ol>
        {chapters.map((id) => (
          <li key={id}>
            <a href={to(`${view}/${id}`, l10n.locale)}>
              {text(id)}
              <Forward size={16} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ol>
    </article>
  );
}
