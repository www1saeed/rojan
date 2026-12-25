/** A number from 0 to 19 as the Maya wrote it: a dot is one, a bar is five, a shell is nothing. */
export function Numeral({ value }: { value: number }) {
  const bars = Math.floor(value / 5);
  const dots = value % 5;
  const height = bars * 9 + (dots ? 10 : 0);
  const top = (46 - height) / 2;
  return (
    <svg viewBox="0 0 50 46" className="numeral" aria-hidden="true">
      {value === 0 && (
        <>
          <ellipse cx="25" cy="23" rx="19" ry="10" className="numeral-shell" />
          <path d="M14 23h22M19 18l3 10M31 18l-3 10" className="numeral-shell" />
        </>
      )}
      {Array.from({ length: dots }, (_, i) => (
        <circle key={i} cx={25 + (i - (dots - 1) / 2) * 11} cy={top + 4} r="4" />
      ))}
      {Array.from({ length: bars }, (_, i) => (
        <rect key={i} x="3" y={top + (dots ? 10 : 0) + i * 9} width="44" height="6" rx="2" />
      ))}
    </svg>
  );
}
