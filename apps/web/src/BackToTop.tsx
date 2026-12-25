import { ArrowUp } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { useApp } from './context';

const subscribe = (callback: () => void) => {
  const size = new ResizeObserver(callback);
  size.observe(document.body);
  window.addEventListener('scroll', callback, { passive: true });
  window.addEventListener('resize', callback);
  return () => {
    size.disconnect();
    window.removeEventListener('scroll', callback);
    window.removeEventListener('resize', callback);
  };
};

/** How much of the page has been read, in per cent; 0 near its top. */
const progress = (): number => {
  const { scrollHeight, clientHeight } = document.documentElement;
  if (window.scrollY < clientHeight * 0.75) return 0;
  return Math.min(100, Math.round((window.scrollY / (scrollHeight - clientHeight)) * 100));
};

/** A button on long pages. The ring around it fills while the user reads. */
export function BackToTop() {
  const { l10n } = useApp();
  const read = useSyncExternalStore(subscribe, progress);
  if (read === 0) return null;
  const label = l10n.text('nav.top');
  return (
    <button
      type="button"
      className="to-top"
      aria-label={label}
      data-tip={label}
      onClick={() => {
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
        // The button disappears, so the focus would be lost.
        document.querySelector<HTMLElement>('.brand')?.focus({ preventScroll: true });
      }}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21.5" />
        <circle cx="24" cy="24" r="21.5" pathLength="100" strokeDasharray={`${read} 100`} />
      </svg>
      <ArrowUp size={20} aria-hidden="true" />
    </button>
  );
}
