export const DEVICES = ['ios', 'android', 'computer'] as const;
export type Device = (typeof DEVICES)[number];

/** What the browser says about itself. An iPad calls itself a Mac, but a Mac cannot be touched. */
export function deviceOf(userAgent: string, touchPoints: number): Device {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
  if (/Macintosh/.test(userAgent) && touchPoints > 1) return 'ios';
  return /Android/.test(userAgent) ? 'android' : 'computer';
}
