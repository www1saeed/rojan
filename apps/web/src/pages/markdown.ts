const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#x27;': "'",
};
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#x27);/g, (all) => ENTITIES[all]!);

/** What cannot be used without the page, or is only for the eye. */
const SKIPPED = new Set(['svg', 'button', 'select', 'input', 'nav', 'script', 'style', 'label']);
const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'path', 'circle', 'line']);
const BLOCKS = new Set(
  ['p', 'div', 'section', 'article', 'header', 'figure', 'figcaption', 'ul', 'ol', 'dl'].concat([
    'details',
    'summary',
    'blockquote',
    'pre',
  ]),
);

/**
 * The text of a page for programs that read. It understands what React writes, which is always well
 * formed, and not any HTML.
 */
export function toMarkdown(html: string, site: string): string {
  let out = '';
  /** Names of the open elements inside one that is skipped. */
  let skipped = 0;
  const links: string[] = [];
  /** Cells of the current row, and whether it is the first of its table. */
  let cells = 0;
  let firstRow = false;
  const tags = /<(\/?)([a-z][\w-]*)((?:\s[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)|<!--.*?-->/gi;
  /** A button in a list, such as a prayer time, belongs to its text. */
  const inItem = () => /\n(?:- |\|)[^\n]*$/.test(out);
  const block = (start = '') => {
    out = `${out.trimEnd()}\n\n${start}`;
  };
  for (const [, close, tag = '', attributes = '', self, text] of html.matchAll(tags)) {
    if (text !== undefined) {
      if (!skipped) out += decode(text).replace(/\s+/g, ' ');
      continue;
    }
    if (!tag) continue;
    const name = tag.toLowerCase();
    const get = (key: string) =>
      decode(new RegExp(`\\s${key}="([^"]*)"`).exec(attributes)?.[1] ?? '');
    const single = Boolean(self) || VOID.has(name);
    if (skipped) {
      if (!single) skipped += close ? -1 : 1;
      continue;
    }
    if (
      !close &&
      ((SKIPPED.has(name) && !(name === 'button' && inItem())) || get('aria-hidden') === 'true')
    ) {
      // A drawing says in one sentence what it shows.
      if (get('role') === 'img' && get('aria-label')) block(`*${get('aria-label')}*\n\n`);
      if (!single) skipped = 1;
      continue;
    }
    if (/^h[1-6]$/.test(name)) block(close ? '' : `${'#'.repeat(Number(name[1]))} `);
    else if (name === 'li') out = `${out.trimEnd()}\n${close ? '' : '- '}`;
    else if (name === 'dt') out = close ? `${out.trimEnd()}: ` : `${out.trimEnd()}\n- `;
    else if (name === 'table') {
      block();
      firstRow = !close;
    } else if (name === 'thead' || name === 'tbody') continue;
    else if (name === 'tr') {
      if (!close) {
        out = `${out.trimEnd()}${firstRow ? '\n\n' : '\n'}|`;
        cells = 0;
      } else if (firstRow) {
        out += `\n|${' --- |'.repeat(cells)}`;
        firstRow = false;
      }
    } else if (name === 'td' || name === 'th') {
      if (close) {
        out = `${out.trimEnd()} |`;
        cells += 1;
      } else out += ' ';
    } else if (name === 'strong') out += close ? '** ' : ' **';
    else if (name === 'br') out += '\n';
    else if (name === 'img') {
      const picture = `![${get('alt')}](${new URL(get('src'), site).href})`;
      if (get('alt')) out = inItem() ? `${out}${picture} ` : `${out.trimEnd()}\n\n${picture}\n\n`;
    } else if (name === 'a') {
      if (!close) {
        const { href, hash } = new URL(get('href'), site);
        // Behind a "#" is only the calendar, which has no text of its own.
        links.push(hash ? '' : href);
      }
      const href = close ? links.pop() : links.at(-1);
      if (href) out += close ? `](${href})` : '[';
    } else if (['span', 'small', 'bdi', 'button'].includes(name)) out += ' ';
    // Blocks inside of a list item stay on its line.
    else if (BLOCKS.has(name) && !inItem()) block();
    else if (BLOCKS.has(name)) out += ' ';
  }
  return `${out
    // Marks for the direction of text, which confuse a search.
    .replace(/[\u2066-\u2069]/g, '')
    .replace(/\*\*\s+([^*\n]+?)\s*\*\*/g, '**$1**')
    .replace(/\[\s+/g, '[')
    .replace(/\s+\]\(/g, '](')
    .replace(/ +([,.;:?]|!(?!\[))/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n- (?=\n|$)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()}\n`;
}
