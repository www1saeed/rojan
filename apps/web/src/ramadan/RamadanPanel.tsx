import { MoonStar } from 'lucide-react';
import { useApp } from '../context';
import { to } from '../pages/addresses';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import { TEXTS } from './texts';

/** Whether the start page leads to the page about Ramadan. */
export function RamadanPanel() {
  const { l10n, settings, changeSettings } = useApp();
  const { text } = useScience(TEXTS);
  return (
    <section className="panel">
      <PanelTitle icon={MoonStar}>{l10n.text('view.ramadan')}</PanelTitle>
      <label>
        <input
          type="checkbox"
          checked={settings.ramadan}
          onChange={(e) => changeSettings({ ramadan: e.target.checked })}
        />{' '}
        {text('showCard')}
      </label>
      <p className="hint">{text('showCardHint')}</p>
      {settings.ramadan && <a href={to('ramadan', l10n.locale)}>{text('openPage')}</a>}
    </section>
  );
}
