import { Share2 } from 'lucide-react';
import { useApp } from '../context';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import { ServiceIcon } from './ServiceIcon';
import { SHARE_SERVICES, usualServices } from './services';
import { TEXTS } from './texts';
import './share.css';

/** Which services are offered when something is shared. */
export function ServicePanel() {
  const { settings, changeSettings } = useApp();
  const { text } = useScience(TEXTS);
  const chosen = settings.shareWith ?? usualServices(settings.locale);
  return (
    <section className="panel">
      <PanelTitle icon={Share2}>{text('share')}</PanelTitle>
      <fieldset className="setting share-choice">
        <legend>{text('services')}</legend>
        <div>
          {SHARE_SERVICES.map((service) => (
            <label key={service}>
              <input
                type="checkbox"
                checked={chosen.includes(service)}
                onChange={(e) =>
                  changeSettings({
                    shareWith: SHARE_SERVICES.filter((other) =>
                      other === service ? e.target.checked : chosen.includes(other),
                    ),
                  })
                }
              />
              <span>
                <ServiceIcon service={service} />
                {text(service)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="hint">{text('servicesHint')}</p>
    </section>
  );
}
