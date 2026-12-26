import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context';
import { IconButton } from '../IconButton';
import { useScience } from '../science/use-science';
import { SearchField } from '../SearchField';
import { textFilter } from '../search';
import { idsOf, remember, sortedPhrases } from './phrases';
import { TEXTS } from './texts';

const FIRST = 20;

/** The texts that are offered while typing: look, add, correct and delete. */
export function SavedPhrases() {
  const { personal, change } = useApp();
  const { text } = useScience(TEXTS);
  const { phrases = [] } = personal.data;
  const sorted = sortedPhrases(phrases);
  const [query, setQuery] = useState('');
  const [added, setAdded] = useState('');
  const [edited, setEdited] = useState<{ id: string; name: string } | null>(null);
  const [all, setAll] = useState(false);
  const matches = textFilter(query);
  const found = sorted.filter(({ name }) => matches(name));
  const now = () => new Date().toISOString();

  const add = async () => {
    const name = added.trim();
    if (!name) return;
    if (await change(remember(personal.data, [name], now()), text('saved', { title: name }))) {
      setAdded('');
    }
  };
  const rename = async () => {
    const name = edited?.name.trim();
    const old = phrases.find(({ id }) => id === edited?.id);
    if (!name || !old) return;
    const put = [{ ...old, name, updatedAt: now() }];
    // The old text, and the new one if it was there already.
    const same = [...idsOf(phrases, old.name), ...idsOf(phrases, name)];
    const remove = [...new Set(same)].filter((id) => id !== old.id);
    if (await change({ phrases: { put, remove } }, text('saved', { title: name }))) setEdited(null);
  };
  return (
    <details className="panel phrases">
      <summary>{text('phrasesCount', { count: sorted.length })}</summary>
      <p className="hint">{text('phrasesHint')}</p>
      <form
        className="task-new"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <label>
          {text('phraseNew')}
          <input
            dir="auto"
            autoComplete="off"
            maxLength={300}
            value={added}
            onChange={(e) => setAdded(e.target.value)}
          />
        </label>
        <button type="submit" disabled={!added.trim()}>
          <Plus size={18} aria-hidden="true" />
          {text('phraseAdd')}
        </button>
      </form>
      {sorted.length > FIRST && (
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={text('phraseSearch')}
          aria-label={text('phraseSearch')}
        />
      )}
      <ul>
        {found.slice(0, all ? undefined : FIRST).map(({ id, name }) => (
          <li key={id}>
            {edited?.id === id ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void rename();
                }}
              >
                <input
                  dir="auto"
                  autoComplete="off"
                  autoFocus
                  maxLength={300}
                  aria-label={text('phraseEdit', { title: name })}
                  value={edited.name}
                  onChange={(e) => setEdited({ id, name: e.target.value })}
                />
                <IconButton
                  type="submit"
                  icon={Check}
                  label={text('phraseSave')}
                  disabled={!edited.name.trim()}
                />
                <IconButton icon={X} label={text('phraseCancel')} onClick={() => setEdited(null)} />
              </form>
            ) : (
              <>
                <bdi>{name}</bdi>
                <IconButton
                  icon={Pencil}
                  label={text('phraseEdit', { title: name })}
                  onClick={() => setEdited({ id, name })}
                />
                <IconButton
                  icon={Trash2}
                  label={text('phraseDelete', { title: name })}
                  onClick={() =>
                    void change(
                      { phrases: { remove: idsOf(phrases, name) } },
                      text('deleted', { title: name }),
                    )
                  }
                />
              </>
            )}
          </li>
        ))}
      </ul>
      {!all && found.length > FIRST && (
        <button type="button" onClick={() => setAll(true)}>
          {text('phrasesAll', { count: found.length })}
        </button>
      )}
      {phrases.length > 0 && (
        <button
          type="button"
          className="danger"
          onClick={() =>
            void change(
              { phrases: { remove: phrases.map(({ id }) => id) } },
              text('phrasesCleared'),
            )
          }
        >
          <Trash2 size={18} aria-hidden="true" />
          {text('phrasesClear')}
        </button>
      )}
    </details>
  );
}
