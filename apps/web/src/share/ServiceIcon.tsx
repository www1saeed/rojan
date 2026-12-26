import { Mail, MessageSquareText } from 'lucide-react';
import { useId } from 'react';
import { LOGOS } from './logos';
import type { ShareService } from './services';

/** The mark of a service in its color. The name stands next to it. */
export function ServiceIcon({ service }: { service: ShareService }) {
  const id = useId();
  return (
    <span className="service-icon" data-service={service} aria-hidden="true">
      {service === 'mail' ? (
        <Mail />
      ) : service === 'sms' ? (
        <MessageSquareText />
      ) : service === 'bale' ? (
        <svg viewBox="0 0 1000 1000">
          <linearGradient id={id} x1="80%" y1="9%" x2="9%" y2="80%">
            <stop offset="0" stopColor="#4cebb4" />
            <stop offset="1" stopColor="#2e2e74" />
          </linearGradient>
          <g transform="translate(-12 -12)">
            <path d={LOGOS.bale} fill={`url(#${id})`} />
            <path d={LOGOS.baleTick} fill="#fff" />
          </g>
        </svg>
      ) : (
        <svg viewBox={service === 'eitaa' ? '5 0 501 512' : '0 0 24 24'}>
          <path d={LOGOS[service]} fill="currentColor" />
        </svg>
      )}
    </span>
  );
}
