import { History } from 'lucide-react';
import { useId, useState, type ComponentProps, type Ref } from 'react';
import { useApp } from '../context';
import { useScience } from '../science/use-science';
import { suggest } from './phrases';
import { TEXTS } from './texts';

/** A text field that offers what was entered before. */
export function PhraseInput({
  value,
  query = value,
  onChange,
  onPick = onChange,
  onKeyDown,
  ...input
}: {
  value: string;
  /** The part that is looked up, if not everything. */
  query?: string;
  onChange: (value: string) => void;
  onPick?: (phrase: string) => void;
  ref?: Ref<HTMLInputElement>;
} & Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'ref'>) {
  const { personal } = useApp();
  const { text } = useScience(TEXTS);
  const list = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const found = open ? suggest(personal.data.phrases, query) : [];
  const chosen = found[active];
  const close = () => {
    setOpen(false);
    setActive(-1);
  };
  const pick = (name: string) => {
    onPick(name);
    close();
  };
  return (
    <span className="phrase-input">
      <input
        dir="auto"
        autoComplete="off"
        maxLength={300}
        {...input}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={found.length > 0}
        aria-controls={found.length > 0 ? list : undefined}
        aria-activedescendant={chosen ? `${list}-${active}` : undefined}
        value={value}
        onChange={(e) => {
          setOpen(true);
          setActive(-1);
          onChange(e.target.value);
        }}
        onBlur={close}
        onKeyDown={(e) => {
          if (found.length > 0 && !e.nativeEvent.isComposing) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              const step = e.key === 'ArrowDown' ? 1 : -1;
              // One more place than there are texts: the field itself.
              const places = found.length + 1;
              setActive(((active + 1 + step + places) % places) - 1);
              return;
            }
            if (e.key === 'Escape') {
              // Only the list closes, not the dialog around it.
              e.preventDefault();
              e.stopPropagation();
              close();
              return;
            }
            if (e.key === 'Enter' && chosen) {
              e.preventDefault();
              pick(chosen.name);
              return;
            }
          }
          onKeyDown?.(e);
        }}
      />
      {found.length > 0 && (
        <ul id={list} role="listbox" aria-label={text('phrases')}>
          {found.map(({ id, name }, i) => (
            <li
              key={id}
              id={`${list}-${i}`}
              role="option"
              aria-selected={i === active}
              // The field keeps the focus.
              onPointerDown={(e) => e.preventDefault()}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                // Inside of a label, a click would also go to the field.
                e.preventDefault();
                pick(name);
              }}
            >
              <History size={16} aria-hidden="true" />
              <bdi>{name}</bdi>
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}
