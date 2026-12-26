import { platform } from '@platform';
import { Copy } from 'lucide-react';
import { useState } from 'react';
import { useScience } from '../science/use-science';
import { TEXTS } from './texts';

/** On an iPhone, links open in the browser, but the app on the home screen has data of its own. */
export function OtherApp({ address }: { address: string }) {
  const { text } = useScience(TEXTS);
  const [copied, setCopied] = useState(false);
  const { install } = platform;
  if (install?.device() !== 'ios' || install.installed()) return null;
  return (
    <section className="panel">
      <p>{text('otherApp')}</p>
      <button
        type="button"
        onClick={() =>
          void platform.copyText(address).then(
            () => setCopied(true),
            () => undefined,
          )
        }
      >
        <Copy size={18} aria-hidden="true" />
        {text('copy')}
      </button>
      <p role="status" className="hint">
        {copied && text('copied')}
      </p>
    </section>
  );
}
