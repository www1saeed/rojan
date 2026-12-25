import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { engine } from '../../calendar';
import { useApp } from '../../context';
import { IconButton } from '../../IconButton';
import { Chapter } from '../Chapter';
import { useScience } from '../use-science';
import { MonthStarts } from './MonthStarts';
import { Phases } from './Phases';
import { TEXTS } from './texts';
import { Wandering, WANDERING_YEARS } from './Wandering';

/** How the lunar calendar follows the moon, and why its months pass through the seasons. */
export function MoonChapter() {
  const { today } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { year: current } = engine.fromDayNumber(today, 'lunar-hijri');
  const [year, setYear] = useState(current);
  const { first, last } = engine.yearRange('lunar-hijri');
  const choose = (value: number) => setYear(Math.max(first, Math.min(last, value)));
  const [Back, Forward] =
    l10n.locale === 'fa' ? [ChevronRight, ChevronLeft] : [ChevronLeft, ChevronRight];
  const remainder = (11 * year + 14) % 30;
  return (
    <Chapter id="moon" lead={text('lead')} sources={text('sources')}>
      <section>
        <h2>{text('phaseTitle')}</h2>
        <p>{text('phaseText')}</p>
        <Phases today={today} />
        <p className="hint">{text('scale')}</p>
      </section>

      <section>
        <h2>{text('startTitle')}</h2>
        <p>{text('startText')}</p>
        <div className="panel">
          <div className="year-choice">
            <IconButton icon={Back} label={text('earlier')} onClick={() => choose(year - 1)} />
            <strong>{l10n.number(year)}</strong>
            <IconButton icon={Forward} label={text('later')} onClick={() => choose(year + 1)} />
          </div>
          <MonthStarts year={year} />
        </div>
        <p>{text('startNote')}</p>
      </section>

      <section>
        <h2>{text('ruleTitle')}</h2>
        <p>{text('ruleText', { year })}</p>
        <div className="panel">
          <p dir="ltr" className="formula">
            ({l10n.number(11)} × <b>{l10n.number(year)}</b> + {l10n.number(14)}) mod{' '}
            {l10n.number(30)} = <strong>{l10n.number(remainder)}</strong>
          </p>
          <p>{text(remainder < 11 ? 'leap' : 'common', { year })}</p>
        </div>
        <p>{text('ruleAverage')}</p>
      </section>

      <section>
        <h2>{text('wanderTitle')}</h2>
        <p>{text('wanderText')}</p>
        <div className="panel">
          {/* The whole row has to be within the supported years. */}
          <Wandering first={Math.min(current, last - WANDERING_YEARS + 1)} />
        </div>
      </section>
    </Chapter>
  );
}
