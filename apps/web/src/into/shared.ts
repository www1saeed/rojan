/** What another app has handed over. */
export interface SharedText {
  readonly text: string;
  /** The subject of an email or the title of a page. */
  readonly title?: string;
}

/** Takes the parameters of the web manifest (share_target) out of an address. */
export function sharedIn(search: string): SharedText | undefined {
  const params = new URLSearchParams(search);
  const get = (name: string) => params.get(`shared-${name}`)?.trim() ?? '';
  const [title, text, url] = [get('title'), get('text'), get('url')];
  // Many apps put the address into the text as well.
  const whole = [text, text.includes(url) ? '' : url].filter(Boolean).join('\n');
  if (!title && !whole) return undefined;
  return { text: whole, ...(title ? { title } : {}) };
}
