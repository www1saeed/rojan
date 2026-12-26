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
  const used = new Map<string, Phrase>();
  for (const text of texts) {
    const name = text.trim();
    if (!name) continue;
    const old = known.get(key(name));
    const fresh = { id: old?.id ?? crypto.randomUUID(), createdAt: old?.createdAt ?? now };
    // As it was written last.
    used.set(key(name), { id: fresh.id, name, createdAt: fresh.createdAt, updatedAt: now });
  }
  if (used.size === 0) return {};
  const put = [...used.values()];
  const ids = new Set(put.map(({ id }) => id));
  const others = phrases.filter(({ id }) => !ids.has(id)).sort(lastUsedFirst);
  const remove = others.slice(Math.max(0, MOST_PHRASES - put.length)).map(({ id }) => id);
  return { phrases: { put, ...(remove.length > 0 ? { remove } : {}) } };
}

export const sortedPhrases = (phrases: readonly Phrase[] = []): readonly Phrase[] =>
  [...phrases].sort(lastUsedFirst);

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
