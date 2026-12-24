/** One line of the format: a name, parameters and a value. */
export interface Property {
  readonly name: string;
  readonly params: ReadonlyMap<string, string>;
  readonly value: string;
}

export interface Component {
  readonly name: string;
  readonly properties: Property[];
  readonly children: Component[];
  /** Whether a line in it could not be read. */
  broken: boolean;
}

// With the s flag, because texts can contain U+2028, which a dot does not match otherwise.
const LINE = /^([A-Za-z0-9-]+)((?:;[A-Za-z0-9-]+=(?:"[^"]*"|[^":;])*)*):(.*)$/s;
const PARAMETER = /;([A-Za-z0-9-]+)=((?:"[^"]*"|[^":;])*)/g;

/** Reads the calendars of a file. Undefined if it is something else, cut off or wrongly nested. */
export function parseCalendars(text: string): Component[] | undefined {
  const lines = text
    .replace(/^\ufeff/, '')
    .replace(/\r\n?/g, '\n')
    // Long values continue on lines that begin with a space.
    .replace(/\n[ \t]/g, '')
    .split('\n');
  const calendars: Component[] = [];
  const stack: Component[] = [];
  for (const line of lines) {
    if (line.trim() === '') continue;
    const current = stack.at(-1);
    const [, name, params = '', value = ''] = LINE.exec(line) ?? [];
    if (name === undefined) {
      if (!current) return undefined;
      current.broken = true;
      continue;
    }
    const upper = name.toUpperCase();
    if (upper === 'BEGIN') {
      const component = {
        name: value.trim().toUpperCase(),
        properties: [],
        children: [],
        broken: false,
      };
      if (current) current.children.push(component);
      else if (component.name === 'VCALENDAR') calendars.push(component);
      else return undefined;
      stack.push(component);
    } else if (upper === 'END') {
      if (stack.pop()?.name !== value.trim().toUpperCase()) return undefined;
    } else {
      if (!current) return undefined;
      const map = new Map<string, string>();
      for (const [, key, content] of params.matchAll(PARAMETER)) {
        map.set(key!.toUpperCase(), content!.replaceAll('"', ''));
      }
      current.properties.push({ name: upper, params: map, value });
    }
  }
  return stack.length === 0 && calendars.length > 0 ? calendars : undefined;
}

export const unescapeText = (text: string): string =>
  text.replace(/\\(.)/gs, (_, char: string) => (char === 'n' || char === 'N' ? '\n' : char));

/** Splits a list of texts at commas that are not escaped. */
export const splitTexts = (value: string): string[] =>
  (value.match(/(?:\\.|[^\\,])+/gs) ?? []).map((text) => unescapeText(text).trim()).filter(Boolean);
