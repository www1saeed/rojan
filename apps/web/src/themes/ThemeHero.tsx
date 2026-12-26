import { ArrowRight, Settings2, X } from 'lucide-react';
import { useMemo, type CSSProperties } from 'react';
import { engine, eventCalendar } from '../calendar';
import { CardButton } from '../cards/CardButton';
import { CARD_OF, cardFor } from '../cards/occasion-cards';
import { usePersonalEvents, useApp } from '../context';
import { IconButton } from '../IconButton';
import { to } from '../pages/addresses';
import { titleOf } from '../people/titles';
import { useScience } from '../science/use-science';
import { themesOn, type Found } from './model';
import { TEXTS } from './texts';
import { ThemeArt } from './ThemeArt';
import { themeOf } from './themes';
import './themes.css';
import { useThemeColors } from './use-colors';

const MOST_OTHERS = 4;

/** At the top of the start page on special days: what the day is, with fitting colors. */
export function ThemeHero() {
  const { settings, today, changeSettings } = useApp();
  const personal = usePersonalEvents(today);
  const { themeOrder: order, themesOff: off, themeAllMourning: allMourning } = settings;
  const found = useMemo(
    () =>
      themesOn(today, eventCalendar.between(today, today), personal, { order, off, allMourning }),
    [today, personal, order, off, allMourning],
  );
  const shown = settings.themeHidden === today ? undefined : found[0];
  useThemeColors(settings.themeColors ? shown?.id : undefined);
  if (!shown) return null;
  return (
    <ThemeBand
      found={shown}
      others={found.slice(1)}
      onHide={() => changeSettings({ themeHidden: today })}
    />
  );
}

/** Without "onHide", it is only an example in the settings. */
export function ThemeBand(props: { found: Found; others?: readonly Found[]; onHide?: () => void }) {
  const { found, others = [], onHide } = props;
  const { l10n, text } = useScience(TEXTS);
  const { today } = useApp();
  const theme = themeOf(found.id);
  const solar = engine.fromDayNumber(today, 'solar-hijri');
  const titles = ({ id, occasions, people }: Found): string[] => {
    if (id === 'nowruz')
      return [text('title.nowruz', { year: solar.month === 1 ? solar.year : solar.year + 1 })];
    if (id === 'ramadan') {
      return [text('title.ramadan', { year: engine.fromDayNumber(today, 'lunar-hijri').year })];
    }
    if (themeOf(id).titled) return [text(`title.${id}` as 'title.halloween')];
    return [
      ...people.map((occurrence) => titleOf(l10n, occurrence)),
      ...occasions.map(({ event }) => event.title[l10n.locale]),
    ];
  };
  const [title = text(`group.${theme.group}`), ...more] = titles(found);
  const also = [...more, ...others.flatMap(titles)];
  const person = found.people[0];
  const occasion = theme.still
    ? undefined
    : (found.occasions.map(({ event }) => CARD_OF[event.id]).find(Boolean) ?? theme.card);
  const start = person ? cardFor(person) : occasion && { occasion };
  const { from, to: end, ink, accent } = theme.hero;
  const style = {
    '--from': from,
    '--to': end,
    '--ink': ink,
    '--accent': accent,
  } as CSSProperties;
  return (
    <section className="theme-hero" data-theme={found.id} aria-label={title} style={style}>
      <ThemeArt id={found.id} />
      <div>
        <h2>
          <bdi>{title}</bdi>
        </h2>
        <p>{text(`greeting.${found.id}`)}</p>
        {also.length > 0 && (
          <p className="theme-also">
            {text('also')} {also.slice(0, MOST_OTHERS).join(l10n.text('list.separator'))}
            {also.length > MOST_OTHERS && ' …'}
          </p>
        )}
        {onHide && (
          <div className="theme-actions">
            {start && <CardButton start={start} title={title} />}
            {theme.page && (
              <a href={to(theme.page, l10n.locale)}>
                {text(`page.${theme.page}`)}
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>
      {onHide && (
        <div className="theme-corner">
          <a
            className="icon-button"
            href={to('settings', l10n.locale)}
            aria-label={text('settings')}
            data-tip={text('settings')}
          >
            <Settings2 size={20} aria-hidden="true" />
          </a>
          <IconButton icon={X} label={text('hide')} onClick={onHide} />
        </div>
      )}
    </section>
  );
}
