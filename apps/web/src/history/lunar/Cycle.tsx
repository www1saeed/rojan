import { useScience } from '../../science/use-science';
import { cyclePlace, isLong, type Scheme } from './model';
import { TEXTS } from './texts';

/** The thirty years of a cycle; the longer ones are marked. */
export function Cycle({ year, scheme }: { year: number; scheme: Scheme }) {
  const { l10n, text } = useScience(TEXTS);
  const first = year - cyclePlace(year) + 1;
  const years = Array.from({ length: 30 }, (_, i) => first + i);
  return (
    <ol className="cycle-years" aria-label={text('cycleLabel')}>
      {years.map((item) => {
        const long = isLong(item, scheme);
        return (
          <li key={item} data-leap={long || undefined} data-chosen={item === year || undefined}>
            <span>{l10n.number(item)}</span>
            <small>{l10n.number(long ? 355 : 354)}</small>
          </li>
        );
      })}
    </ol>
  );
}
