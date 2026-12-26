import type { EventOccurrence } from '@rojan/calendar-data';
import { ArrowDown, ArrowUp, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context';
import { eventCalendar, FIRST_DAY, LAST_DAY } from '../calendar';
import { Choice } from '../Choice';
import { IconButton } from '../IconButton';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import type { ThemeGroup } from './groups';
import type { Found } from './model';
import { TEXTS } from './texts';
import { ThemeBand } from './ThemeHero';
import { THEME_IDS, themeOf, type ThemeId } from './themes';
import { useThemeColors } from './use-colors';

let examples: ReadonlyMap<ThemeId, Found> | undefined;
/**
 * An example has the name of a real day. The whole calendar is searched only once, because the list
 * needs the names of all themes whenever a setting changes.
 */
function example(id: ThemeId): Found {
  if (!examples) {
    const first = new Map<string, EventOccurrence>();
    for (const occurrence of eventCalendar.between(FIRST_DAY, LAST_DAY)) {
      if (!first.has(occurrence.event.id)) first.set(occurrence.event.id, occurrence);
    }
    const all = [...first.values()];
    examples = new Map(
      THEME_IDS.map((theme) => {
        const { events } = themeOf(theme).days;
        const occurrence = events && all.find(({ event }) => events.includes(event.id));
        return [theme, { id: theme, occasions: occurrence ? [occurrence] : [], people: [] }];
      }),
    );
  }
  return examples.get(id)!;
}

/** Which themes the start page has, and which one comes first. */
export function ThemePanel() {
  const { l10n, settings, changeSettings } = useApp();
  const { text } = useScience(TEXTS);
  const { themeOrder: order, themesOff: off, themeAllMourning, themeColors } = settings;
  const [shown, setShown] = useState<ThemeId | 'none'>('none');
  useThemeColors(shown === 'none' || !themeColors ? undefined : shown);

  const move = (group: ThemeGroup, by: 1 | -1) => {
    const next = order.filter((other) => other !== group);
    next.splice(order.indexOf(group) + by, 0, group);
    changeSettings({ themeOrder: next });
  };
  const nameOf = (id: ThemeId): string => {
    const theme = themeOf(id);
    if (theme.titled) {
      return text(`title.${id}` as 'title.halloween', { year: '' }).trim();
    }
    return example(id).occasions[0]?.event.title[l10n.locale] ?? text(`group.${theme.group}`);
  };
  return (
    <section className="panel theme-panel">
      <PanelTitle icon={Sparkles}>{text('panel')}</PanelTitle>
      <p className="hint">{text('intro')}</p>
      <fieldset className="setting">
        <legend>{text('first')}</legend>
        <ol>
          {order.map((group, i) => {
            const name = text(`group.${group}`);
            return (
              <li key={group}>
                <label>
                  <input
                    type="checkbox"
                    checked={!off.includes(group)}
                    onChange={(e) =>
                      changeSettings({
                        themesOff: e.target.checked
                          ? off.filter((other) => other !== group)
                          : [...off, group],
                      })
                    }
                  />
                  {name}
                </label>
                {/* Not "disabled": the button would lose the focus at the end of the list. */}
                <IconButton
                  icon={ArrowUp}
                  label={text('up', { name })}
                  aria-disabled={i === 0}
                  onClick={() => i > 0 && move(group, -1)}
                />
                <IconButton
                  icon={ArrowDown}
                  label={text('down', { name })}
                  aria-disabled={i === order.length - 1}
                  onClick={() => i < order.length - 1 && move(group, 1)}
                />
              </li>
            );
          })}
        </ol>
        <label className="theme-colors">
          <input
            type="checkbox"
            checked={themeAllMourning}
            disabled={off.includes('mourning')}
            onChange={(e) => changeSettings({ themeAllMourning: e.target.checked })}
          />
          {text('allMourning')}
        </label>
        <label className="theme-colors">
          <input
            type="checkbox"
            checked={themeColors}
            onChange={(e) => changeSettings({ themeColors: e.target.checked })}
          />
          {text('colors')}
        </label>
      </fieldset>
      <Choice
        label={text('preview')}
        value={shown}
        options={['none', ...THEME_IDS] as const}
        name={(id) => (id === 'none' ? text('preview.none') : nameOf(id))}
        onChange={setShown}
      />
      {shown !== 'none' && <ThemeBand found={example(shown)} />}
    </section>
  );
}
