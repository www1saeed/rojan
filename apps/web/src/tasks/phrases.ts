import type { PersonalChange, PersonalData, Phrase } from '@rojan/event-engine';
import { fold } from '../search';

/** Enough for years; then the one that was not used for the longest time makes room. */
export const MOST_PHRASES = 500;
const MOST_SHOWN = 6;

const key = (text: string) =>
  fold(text)
    .replace(/[\s\u200c]+/g, ' ')
    .trim();
const lastUsedFirst = (a: Phrase, b: Phrase) => b.updatedAt.localeCompare(a.updatedAt);

/** Remembers texts, or that they were used again. */
export function remember(
  { phrases = [] }: PersonalData,
  texts: readonly string[],
  now: string,
): Pick<PersonalChange, 'phrases'> {
  const known = new Map(phrases.map((phrase) => [key(phrase.name), phrase]));
  const again = new Set<string>();
  const used = new Map<string, Phrase>();
  for (const text of texts) {
    const name = text.trim();
    if (!name) continue;
    const old = known.get(key(name));
    const fresh = { id: old?.id ?? crypto.randomUUID(), createdAt: old?.createdAt ?? now };
    // As it was written last.
    again.add(key(name));
    used.set(key(name), { id: fresh.id, name, createdAt: fresh.createdAt, updatedAt: now });
  }
  if (used.size === 0) return {};
  const put = [...used.values()];
  const ids = new Set(put.map(({ id }) => id));
  const others = phrases.filter(({ id }) => !ids.has(id));
  const twice = others.filter(({ name }) => again.has(key(name)));
  const kept = others.filter(({ name }) => !again.has(key(name))).sort(lastUsedFirst);
  const remove = [...twice, ...kept.slice(Math.max(0, MOST_PHRASES - put.length))].map(
    ({ id }) => id,
  );
  return { phrases: { put, ...(remove.length > 0 ? { remove } : {}) } };
}

/** All with this text. Two devices can have stored it, each with an ID of its own. */
export const idsOf = (phrases: readonly Phrase[], name: string): string[] =>
  phrases.filter((phrase) => key(phrase.name) === key(name)).map(({ id }) => id);

/** Every text once, the last used first. */
export function sortedPhrases(phrases: readonly Phrase[] = []): readonly Phrase[] {
  const seen = new Set<string>();
  return [...phrases].sort(lastUsedFirst).filter(({ name }) => {
    const isNew = !seen.has(key(name));
    seen.add(key(name));
    return isNew;
  });
}

/** Puts a chosen text in the place of the typed one. A day and a time around it stay. */
export function replaceTitle(input: string, title: string, phrase: string): string {
  if (title && input.includes(title)) return input.replace(title, () => phrase);
  // The day was in the middle of the text.
  const typed = title.split(/\s+/);
  const rest = input.split(/\s+/).filter((word) => {
    const at = typed.indexOf(word);
    if (at >= 0) typed.splice(at, 1);
    return at < 0;
  });
  return [phrase, ...rest].filter(Boolean).join(' ');
}

/** Texts that go on like the typed one come first, then those with it inside. */
export function suggest(phrases: readonly Phrase[] = [], typed: string): readonly Phrase[] {
  const query = key(typed);
  if (!query) return [];
  const found = sortedPhrases(phrases).filter(({ name }) => {
    const text = key(name);
    return text !== query && text.includes(query);
  });
  const starts = ({ name }: Phrase) => key(name).startsWith(query);
  return [...found.filter(starts), ...found.filter((p) => !starts(p))].slice(0, MOST_SHOWN);
}
