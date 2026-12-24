import { CATEGORY_COLORS, type Category } from '@rojan/event-engine';
import { useState } from 'react';
import { useApp } from './context';

function ColorSelect(props: {
  value: Category['color'];
  onChange: (color: Category['color']) => void;
}) {
  const { l10n } = useApp();
  return (
    <select
      aria-label={l10n.text('category.color')}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value as Category['color'])}
    >
      {CATEGORY_COLORS.map((color) => (
        <option key={color} value={color}>
          {l10n.text(`color.${color}`)}
        </option>
      ))}
    </select>
  );
}

export function CategoryEditor() {
  const { l10n, personal, change } = useApp();
  const { events, categories } = personal.data;
  const [name, setName] = useState('');
  const [color, setColor] = useState<Category['color']>('blue');

  const save = (category: Category) =>
    change({ categories: { put: [category] } }, l10n.text('event.saved', { title: category.name }));
  const add = async () => {
    const trimmed = name.trim();
    if (trimmed && (await save({ id: crypto.randomUUID(), name: trimmed, color }))) setName('');
  };
  const remove = (category: Category) => {
    const updatedAt = new Date().toISOString();
    const affected = events
      .filter((event) => event.categoryId === category.id)
      .map(({ categoryId, ...event }) => ({ ...event, updatedAt }));
    return change(
      { categories: { remove: [category.id] }, events: { put: affected } },
      l10n.text('category.deleted', { name: category.name }),
    );
  };

  return (
    <section className="panel">
      <h2>{l10n.text('category.title')}</h2>
      <ul className="categories">
        {[...categories]
          .sort((a, b) => a.name.localeCompare(b.name, l10n.locale))
          .map((category) => (
            <li key={category.id} data-color={category.color}>
              <input
                // A change from elsewhere replaces what is shown.
                key={category.name}
                aria-label={l10n.text('category.name')}
                defaultValue={category.name}
                maxLength={100}
                onBlur={(e) => {
                  const next = e.target.value.trim();
                  if (next && next !== category.name) void save({ ...category, name: next });
                  else e.target.value = category.name;
                }}
              />
              <ColorSelect
                value={category.color}
                onChange={(next) => void save({ ...category, color: next })}
              />
              <button
                type="button"
                className="danger"
                aria-label={l10n.text('category.delete', { name: category.name })}
                onClick={() => void remove(category)}
              >
                {l10n.text('event.delete')}
              </button>
            </li>
          ))}
      </ul>
      <form
        className="category-new"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <input
          aria-label={l10n.text('category.new')}
          placeholder={l10n.text('category.new')}
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
        />
        <ColorSelect value={color} onChange={setColor} />
        <button type="submit">{l10n.text('category.add')}</button>
      </form>
    </section>
  );
}
