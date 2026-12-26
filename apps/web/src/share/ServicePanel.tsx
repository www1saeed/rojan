import { Share2 } from 'lucide-react';
import { useApp } from '../context';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import { ServiceIcon } from './ServiceIcon';
import { SHARE_SERVICES } from './services';
import { TEXTS } from './texts';
import { useServices } from './use-services';
import './share.css';

/** Which services are offered when something is shared. */
export function ServicePanel() {
  const { changeSettings } = useApp();
  const { text } = useScience(TEXTS);
  const { available, wanted } = useServices();
  if (available.length === 0) return null;
  return (
    <section className="panel">
      <PanelTitle icon={Share2}>{text('share')}</PanelTitle>
      <fieldset className="setting share-choice">
        <legend>{text('services')}</legend>
        <div>
          {available.map((service) => (
            <label key={service}>
              <input
                type="checkbox"
                checked={wanted.includes(service)}
                onChange={(e) =>
                  changeSettings({
                    shareWith: SHARE_SERVICES.filter((other) =>
                      other === service ? e.target.checked : wanted.includes(other),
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
