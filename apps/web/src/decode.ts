const [LF, CR, TAB, SPACE] = [10, 13, 9, 32];

/**
 * The text of a calendar file, or undefined if it is not UTF-8, which the format demands. Long lines
 * are joined first, because some programs break them in the middle of a character.
 */
export function decodeCalendarFile(bytes: Uint8Array): string | undefined {
  const joined = new Uint8Array(bytes.length);
  let length = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    const lineBreak = bytes[i] === CR && bytes[i + 1] === LF ? 2 : bytes[i] === LF ? 1 : 0;
    const next = bytes[i + lineBreak];
    if (lineBreak > 0 && (next === SPACE || next === TAB)) i += lineBreak;
    else joined[length++] = bytes[i]!;
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(joined.subarray(0, length));
  } catch {
    return undefined;
  }
}
