import { CalendarHeart, CalendarRange, Printer, Rss } from 'lucide-react';
import { useSubpage } from '../browser-state';
import { engine } from '../calendar';
import { useApp } from '../context';
import { PanelTitle } from '../PanelTitle';
import { CALENDAR_YEARS, to } from '../pages/addresses';
import { monthsOf } from '../period';
import { useScience } from '../science/use-science';
import { Holidays } from './Holidays';
import { solarYear, wantedYear } from './model';
import { TEXTS } from './texts';
import { YearMonths } from './YearMonths';

/** A year of the Persian calendar as a page of its own, the same for everyone. */
export default function CalendarPage() {
  const { l10n, l10nFor, today, select } = useApp();
  const { text, gregorian } = useScience(TEXTS);
  const asked = Number(useSubpage());
  const year = CALENDAR_YEARS.find((item) => item === asked) ?? wantedYear(today);
  const { first, last, leap, holidays, days, fridays } = solarYear(year);
  const { locale } = l10n;
  const date = `${l10n.weekday(engine.weekday(first))}${l10n.text('list.separator')}${gregorian(first)}`;
  return (
    <article className="calendar-page">
      <header>
        <h1 className="page-title">{text('title', { year })}</h1>
        <p data-calendar="gregorian">{monthsOf(l10nFor, 'gregorian', first, last)}</p>
        <p>{text('lead', { year })}</p>
        <nav aria-label={l10n.text('nav.year')}>
          {CALENDAR_YEARS.map((item) => (
            <a
              key={item}
              className="button-like"
              href={to(`calendar/${item}`, locale)}
              aria-current={item === year ? 'page' : undefined}
            >
              {text('other', { year: item })}
            </a>
          ))}
          <a
            className="button-like"
            href={to('year', locale)}
            onClick={() => select(today >= first && today <= last ? today : first)}
          >
            <CalendarRange size={18} aria-hidden="true" />
            {text('open')}
          </a>
          <a className="button-like" href={to(`print/${year}`, locale)}>
            <Printer size={18} aria-hidden="true" />
            {l10n.text('view.print')}
          </a>
          <a className="button-like" href={to('subscribe', locale)}>
            <Rss size={18} aria-hidden="true" />
            {l10n.text('view.subscribe')}
          </a>
        </nav>
      </header>
      <YearMonths calendar="solar-hijri" year={year} holidays={holidays} />
      <p className="hint">{text('colours')}</p>
      <section className="panel year-holidays">
        <PanelTitle icon={CalendarHeart}>{text('holidays', { year })}</PanelTitle>
        <p>
          {text('begins', {
            year,
            date,
            days: last - first + 1,
            leap: text(leap ? 'leap' : 'common'),
          })}{' '}
          {text('count', { count: days, free: fridays })}
        </p>
        <Holidays calendar="solar-hijri" other="gregorian" holidays={holidays} />
        <p className="hint">{text('lunar')}</p>
        <p>
          <a href={to('nowruz', locale)}>{text('nowruz')}</a>
          {' · '}
          <a href={to('occasions', locale)}>{text('occasions')}</a>
        </p>
      </section>
    </article>
  );
}
