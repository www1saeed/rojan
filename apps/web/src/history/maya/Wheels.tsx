import { useScience } from '../../science/use-science';
import { DAYS, MONTHS, type MayaDate } from './model';
import { TEXTS } from './texts';

const NUMBERS = Array.from({ length: 13 }, (_, i) => i + 1);

/** Three rings that turn at their own pace. Below the mark at the top is the day. */
export function Wheels({ date, label }: { date: MayaDate; label: string }) {
  const { l10n } = useScience(TEXTS);
  const { number, name, day, month } = date;
  // The ring of months moves a little with every day.
  const length = month === 18 ? 5 : 20;
  return (
    <svg viewBox="0 0 440 440" className="wheels" role="img" aria-label={label}>
      <Ring
        items={MONTHS}
        from={172}
        to={212}
        turn={month + (day + 0.5) / length - 0.5}
        chosen={month}
      />
      <Ring items={DAYS} from={120} to={166} turn={name} chosen={name} />
      <Ring
        items={NUMBERS.map((value) => l10n.number(value))}
        from={72}
        to={114}
        turn={number - 1}
        chosen={number - 1}
      />
      <path d="M220 16l-9 -14h18z" className="wheel-mark" />
    </svg>
  );
}

function Ring(props: {
  items: readonly string[];
  from: number;
  to: number;
  turn: number;
  chosen: number;
}) {
  const { items, from, to, turn, chosen } = props;
  const step = 360 / items.length;
  const point = (radius: number, degrees: number) => {
    const angle = ((degrees - 90) * Math.PI) / 180;
    return `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
  };
  const half = step / 2 - 0.6;
  const shape = `M${point(from, -half)}L${point(to, -half)}A${to} ${to} 0 0 1 ${point(to, half)}L${point(from, half)}A${from} ${from} 0 0 0 ${point(from, -half)}Z`;
  return (
    <g transform={`translate(220 220) rotate(${(-turn * step).toFixed(3)})`}>
      {items.map((item, i) => (
        <g key={item} transform={`rotate(${i * step})`} data-chosen={i === chosen || undefined}>
          <path d={shape} />
          <text y={-(from + to) / 2} dy="0.35em">
            {item}
          </text>
        </g>
      ))}
    </g>
  );
}
