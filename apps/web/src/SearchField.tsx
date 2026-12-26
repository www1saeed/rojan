import { Search, X } from 'lucide-react';
import { useRef, type ComponentProps } from 'react';
import { useApp } from './context';

/** A field to search in, with a button that empties it. Not every browser has one of its own. */
export function SearchField({
  value,
  onChange,
  ...input
}: {
  value: string;
  onChange: (value: string) => void;
} & Omit<ComponentProps<'input'>, 'type' | 'value' | 'onChange'>) {
  const { l10n } = useApp();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="search">
      <Search size={18} aria-hidden="true" />
      <input
        ref={ref}
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        {...input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value !== '' && (
        <button
          type="button"
          className="search-clear"
          aria-label={l10n.text('search.clear')}
          onClick={() => {
            onChange('');
            // The button disappears, so the focus would be lost.
            ref.current?.focus();
          }}
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
