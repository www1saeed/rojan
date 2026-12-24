/** Modulo with a result that is never negative. */
export const mod = (value: number, divisor: number): number =>
  ((value % divisor) + divisor) % divisor;
