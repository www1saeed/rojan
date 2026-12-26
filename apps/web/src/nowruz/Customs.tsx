import { BookOpenCheck, CircleQuestionMark, Flame, Landmark, Leaf, Trees } from 'lucide-react';
import { useRef, useState } from 'react';
import { useApp } from '../context';
import { Picture } from '../history/Picture';
import { to } from '../pages/addresses';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import { CUSTOMS, LINKS } from './customs-texts';
import { writeDay } from './dates';
import { questions } from './faq';
import { eveningOfFires, type Nowruz } from './model';

/** The seven things. The style sheet knows where they are in the picture. */
const TABLE = ['sabzeh', 'samanu', 'senjed', 'serkeh', 'sib', 'sir', 'somaq'] as const;

export function Customs({ nowruz }: { nowruz: Nowruz }) {
  const app = useApp();
  const { l10n, text } = useScience(CUSTOMS);
  return (
    <>
      <h2 className="customs-title">{text('customsTitle')}</h2>
      <p>{text('customsLead')}</p>
      <HaftSin />
      <div className="settings">
        <div>
          <section className="panel">
            <PanelTitle icon={Flame}>{text('fire')}</PanelTitle>
            <p>
              <strong>
                {text('when', {
                  year: nowruz.year,
                  date: writeDay(app, eveningOfFires(nowruz.day)),
                })}
              </strong>
            </p>
            <p>{text('fireText')}</p>
          </section>
          <section className="panel">
            <PanelTitle icon={Trees}>{text('nature')}</PanelTitle>
            <p>
              <strong>
                {text('when', { year: nowruz.year, date: writeDay(app, nowruz.day + 12) })}
              </strong>
            </p>
            <p>{text('natureText')}</p>
          </section>
          <section className="panel">
            <PanelTitle icon={CircleQuestionMark}>{text('faqTitle')}</PanelTitle>
            {questions(app, nowruz).map(({ question, answer }) => (
              <div key={question}>
                <h3>{question}</h3>
                <p>{answer}</p>
              </div>
            ))}
          </section>
        </div>
        <div>
          <section className="panel">
            <PanelTitle icon={Landmark}>{text('historyTitle')}</PanelTitle>
            <p>{text('history1')}</p>
            <Picture
              id="persepolis"
              alt={text('persepolisAlt')}
              caption={text('persepolisCaption')}
            />
            <p>{text('history2')}</p>
            <p>{text('history3')}</p>
            <p>
              {text('history4')}{' '}
              <a href={to('history/timeline', l10n.locale)}>{text('reformLink')}</a>
            </p>
            <p>{text('history5')}</p>
          </section>
          <section className="panel">
            <PanelTitle icon={BookOpenCheck}>{text('sources')}</PanelTitle>
            <ul className="hint">
              {LINKS.map(([name, url]) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer" dir="ltr" lang="en">
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

/** A picture of the table: a number in it leads to the name and meaning, and the other way round. */
function HaftSin() {
  const { l10n, text } = useScience(CUSTOMS);
  const [chosen, setChosen] = useState<number>();
  const list = useRef<HTMLOListElement>(null);
  const choose = (index: number) => {
    setChosen(index);
    list.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  };
  return (
    <section className="panel haft-sin">
      <PanelTitle icon={Leaf}>{text('haftSin')}</PanelTitle>
      <p>{text('haftSinText')}</p>
      <div>
        <Picture id="haftsin" alt={text('haftSinAlt')} caption={text('haftSinCaption')}>
          {TABLE.map((id, i) => (
            <button
              key={id}
              type="button"
              className="spot"
              data-thing={id}
              aria-label={`${l10n.number(i + 1)} ${text(id)}`}
              aria-pressed={i === chosen}
              onClick={() => choose(i)}
            >
              {l10n.number(i + 1)}
            </button>
          ))}
        </Picture>
        <ol ref={list}>
          {TABLE.map((id, i) => {
            const [name, ...meaning] = text(id).split(':');
            return (
              <li key={id} data-chosen={i === chosen || undefined}>
                <strong>{name}</strong>:{meaning.join(':')}
              </li>
            );
          })}
        </ol>
      </div>
      <p>{text('more')}</p>
    </section>
  );
}
