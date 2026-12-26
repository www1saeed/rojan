import { CALENDAR_KINDS, type DayNumber } from '@rojan/calendar-core';
import { ArrowLeftRight, Cake, Lightbulb } from 'lucide-react';
import { engine } from '../calendar';
import { useApp } from '../context';
import '../install/install.css';
import { Marked } from '../Marked';
import { PanelTitle } from '../PanelTitle';
import { to } from '../pages/addresses';
import { roundDays } from '../people/model';
import './dates.css';
import { DayField, useTypedDay } from './DayField';
import { addMonths, periodBetween } from './model';
import { useDates } from './use-dates';

const GOOD = [1, 2, 3, 4] as const;

/** How old somebody is, in years, months and days of each calendar. */
export default function AgeView() {
  const { today } = useApp();
  const { l10n, text } = useDates();
  const birth = useTypedDay(undefined);
  const on = useTypedDay(today);
  return (
    <article className="install">
      <section className="panel date-tool">
        <h1>{text('title')}</h1>
        <p>{text('lead')}</p>
        <DayField label={text('birth')} typed={birth} />
        <DayField label={text('on')} typed={on} />
        <div aria-live="polite">
          {birth.day !== undefined && on.day !== undefined && (
            <Age birth={birth.day} day={on.day} calendar={birth.calendar} />
          )}
        </div>
        <p className="hint">{text('keep.hint')}</p>
        <p>
          <a className="button-like" href={to('birthdays', l10n.locale)}>
            <Cake size={18} aria-hidden="true" />
            {text('keep')}
          </a>
        </p>
      </section>
      <section className="panel">
        <PanelTitle icon={Lightbulb}>{text('why.title')}</PanelTitle>
        <ul className="install-list">
          {GOOD.map((number) => (
            <li key={number}>
              <Marked>{text(`why.${number}`)}</Marked>
            </li>
          ))}
        </ul>
      </section>
      <section className="panel">
        <PanelTitle icon={ArrowLeftRight}>{text('more')}</PanelTitle>
        <ul className="install-list">
          <li>
            <a href={to('converter', l10n.locale)}>{text('more.converter')}</a>
          </li>
          <li>
            <a href={to('science/conversion', l10n.locale)}>{text('more.science')}</a>
          </li>
        </ul>
      </section>
    </article>
  );
}

function Age(props: {
  birth: DayNumber;
  day: DayNumber;
  calendar: (typeof CALENDAR_KINDS)[number];
}) {
  const { birth, day, calendar } = props;
  const { l10nFor } = useApp();
  const { l10n, text, period } = useDates();
  if (birth > day) return <p className="error">{text('before')}</p>;
  const age = periodBetween(birth, day, calendar);
  const birthday = age.months === 0 && age.days === 0 && age.years > 0;
  const next = nextBirthday(birth, age.years, calendar);
  const round = roundDays(birth, day);
  const date = (value: DayNumber) => l10nFor(calendar).date(engine.fromDayNumber(value, calendar));
  return (
    <>
      <h2>{text('age')}</h2>
      <p className="date-result">{period(age)}</p>
      <ul>
        {birthday && <li>{text('next.today')}</li>}
        {next !== undefined && <li>{text('next', { date: date(next), days: next - day })}</li>}
        <li>{text('lived', { days: day - birth })}</li>
        <li>{text('weekday', { weekday: l10n.weekday(engine.weekday(birth)) })}</li>
        {round.day <= engine.range.last && (
          <li>{text('round', { days: round.days, date: date(round.day) })}</li>
        )}
      </ul>
      <h3>{text('each')}</h3>
      <dl className="dates">
        {CALENDAR_KINDS.map((kind) => (
          <div key={kind} data-calendar={kind}>
            <dt>{l10n.text(`calendar.${kind}`)}</dt>
            <dd>{period(periodBetween(birth, day, kind))}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function nextBirthday(
  birth: DayNumber,
  age: number,
  calendar: (typeof CALENDAR_KINDS)[number],
): DayNumber | undefined {
  const { year } = engine.fromDayNumber(birth, calendar);
  if (year + age + 1 > engine.yearRange(calendar).last) return undefined;
  return addMonths(birth, (age + 1) * 12, calendar);
}
