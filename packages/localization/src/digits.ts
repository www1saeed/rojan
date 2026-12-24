export type DigitStyle = 'latin' | 'persian';

const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';

export const formatDigits = (value: number | string, style: DigitStyle): string =>
  style === 'latin' ? String(value) : String(value).replace(/\d/g, (d) => PERSIAN[Number(d)]!);

/** Reads a whole number written in Latin, Persian or Arabic digits. */
export function parseInteger(text: string): number | undefined {
  const latin = text
    .trim()
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  return /^\d+$/.test(latin) ? Number(latin) : undefined;
}
