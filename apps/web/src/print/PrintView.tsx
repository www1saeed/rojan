import { platform } from '@platform';
import { CALENDAR_KINDS, type CalendarKind } from '@rojan/calendar-core';
import { Printer } from 'lucide-react';
import { useState } from 'react';
import { useSubpage } from '../browser-state';
import { engine } from '../calendar';
import { Choice } from '../Choice';
import { useApp } from '../context';
import { PanelTitle } from '../PanelTitle';
import { siteName } from '../pages/meta';
import { wholeYears } from '../period';
import { useScience } from '../science/use-science';
import './print.css';
import { MonthSheet, YearSheet, type SheetChoice } from './sheets';
import { TEXTS } from './texts';

const SHEETS = ['year', 'months', 'month'] as const;

/** The next year that can be printed. */
function within(calendar: CalendarKind, year: number): number {
  const { first, last } = wholeYears(calendar);
  return Math.min(Math.max(year, first), last);
}

/** Chooses what is printed and shows the sheets. When printing, only these are left. */
export default function PrintView() {
  const { l10n, settings, selected } = useApp();
  const { text } = useScience(TEXTS);
  // From the page of a Persian year, that year is printed.
  const subpage = Number(useSubpage());
  const asked = within('solar-hijri', subpage) === subpage ? subpage : undefined;
  const [sheets, setSheets] = useState<(typeof SHEETS)[number]>('year');
  const [choice, setChoice] = useState<SheetChoice>(() => {
    const calendar = asked ? 'solar-hijri' : settings.primary;
    return {
      calendar,
      year: asked ?? within(calendar, engine.fromDayNumber(selected, calendar).year),
      // All that the screen shows, also when another one of them is the main calendar here.
      others: CALENDAR_KINDS.filter(
        (kind) =>
          kind !== calendar && (kind === settings.primary || settings.secondary.includes(kind)),
      ),
      occasions: false,
      own: false,
    };
  });
  const [month, setMonth] = useState(() => engine.fromDayNumber(selected, choice.calendar).month);
  const [failed, setFailed] = useState(false);
  const { calendar, year, others, occasions, own } = choice;
  const change = (next: Partial<SheetChoice>) => setChoice({ ...choice, ...next });
  const { first, last } = wholeYears(calendar);

  const changeCalendar = (next: CalendarKind) => {
    // The same time in the other calendar.
    const day = engine.toDayNumber({ calendar, year, month, day: 1 });
    const date = engine.fromDayNumber(day, next);
    // The former main calendar stays on the sheet.
    const kept = CALENDAR_KINDS.filter(
      (kind) => kind !== next && (kind === calendar || others.includes(kind)),
    );
    change({ calendar: next, year: within(next, date.year), others: kept });
    setMonth(date.month);
  };
  const print = () => {
    setFailed(false);
    platform.print(`${siteName(l10n.locale)} ${l10n.number(year)}`).catch(() => setFailed(true));
  };

  return (
    <div className="print">
      <h1 className="page-title">{text('title')}</h1>
      <div className="print-layout">
        <section className="panel print-choice">
          <p>{text('lead')}</p>
          <Choice
            label={text('sheets')}
            value={sheets}
            options={SHEETS}
            name={(option) => text(option)}
            onChange={setSheets}
          />
          <Choice
            label={text('calendar')}
            value={calendar}
            options={CALENDAR_KINDS}
            name={(kind) => l10n.text(`calendar.${kind}`)}
            onChange={changeCalendar}
          />
          <Choice
            label={text('yearOf')}
            value={year}
            options={Array.from({ length: last - first + 1 }, (_, i) => first + i)}
            name={(option) => l10n.number(option)}
            onChange={(next) => change({ year: next })}
          />
          {sheets === 'month' && (
            <Choice
              label={l10n.text('nav.month')}
              value={month}
              options={Array.from({ length: 12 }, (_, i) => i + 1)}
              name={(option) => l10n.monthName(calendar, option)}
              onChange={setMonth}
            />
          )}
          <fieldset>
            <legend>{text('also')}</legend>
            {CALENDAR_KINDS.filter((kind) => kind !== calendar).map((kind) => (
              <label key={kind}>
                <input
                  type="checkbox"
                  checked={others.includes(kind)}
                  onChange={(e) =>
                    change({
                      others: CALENDAR_KINDS.filter((item) =>
                        item === kind ? e.target.checked : others.includes(item),
                      ),
                    })
                  }
                />
                {l10n.text(`calendar.${kind}`)}
              </label>
            ))}
            {sheets !== 'year' && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={occasions}
                    onChange={(e) => change({ occasions: e.target.checked })}
                  />
                  {text('occasions')}
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={own}
                    onChange={(e) => change({ own: e.target.checked })}
                  />
                  {text('own')}
                </label>
                {own && <p className="hint">{text('ownHint')}</p>}
              </>
            )}
          </fieldset>
          <button type="button" className="primary" onClick={print}>
            <Printer size={18} aria-hidden="true" />
            {text('print')}
          </button>
          <p className="hint">{text('paper')}</p>
          <p role="alert" className="error">
            {failed && text('failed')}
          </p>
        </section>
        <section className="print-preview" aria-labelledby="print-preview">
          <PanelTitle icon={Printer}>
            <span id="print-preview">{text('preview')}</span>
          </PanelTitle>
          {sheets === 'year' && <YearSheet {...choice} />}
          {sheets === 'month' && <MonthSheet {...choice} month={month} />}
          {sheets === 'months' &&
            Array.from({ length: 12 }, (_, i) => <MonthSheet key={i} {...choice} month={i + 1} />)}
        </section>
      </div>
    </div>
  );
}
