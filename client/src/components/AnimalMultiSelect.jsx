import { useDeferredValue, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EarTag } from './ui/EarTag.jsx';
import { Icon } from './ui/Icon.jsx';

function normalize(s) {
  return s.toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/**
 * Checkbox list of animals (label = description, value = id) with a search box
 * and a "select all" toggle. `value` is a Set of ids.
 */
export default function AnimalMultiSelect({ animals, value, onChange, label, error }) {
  const { t } = useTranslation();
  const groupId = useId();
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);

  const visible = useMemo(() => {
    const q = normalize(deferred.trim());
    return q ? animals.filter((a) => normalize(a.description).includes(q)) : animals;
  }, [animals, deferred]);

  // "Select all" acts on the animals currently shown, so a search narrows it.
  const allSelected = visible.length > 0 && visible.every((a) => value.has(a.id));

  function toggle(id) {
    const next = new Set(value);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  }

  function toggleAll() {
    const next = new Set(value);
    for (const a of visible) {
      if (allSelected) next.delete(a.id);
      else next.add(a.id);
    }
    onChange(next);
  }

  if (animals.length === 0) {
    return <p className="rounded-control bg-trough px-3 py-3 text-bark">{t('multi.noAnimals')}</p>;
  }

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={error ? `${groupId}-err` : undefined}>
      <legend className="mb-1.5 text-sm font-medium text-bark">{label}</legend>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">{t('multi.search')}</span>
          <Icon name="search" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-lichen" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('multi.search')}
            className="min-h-11 w-full rounded-control border border-furrow bg-trough ps-9 pe-3 text-base placeholder:text-lichen focus:bg-fleece"
          />
        </label>
        <button
          type="button"
          onClick={toggleAll}
          aria-pressed={allSelected}
          className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-3 text-sm font-medium cursor-pointer ${
            allSelected ? 'border-olive bg-olive-wash text-olive-deep' : 'border-furrow-strong bg-fleece text-soil hover:bg-trough'
          }`}
        >
          {allSelected ? <Icon name="check" className="size-4" /> : null}
          {allSelected ? t('multi.deselectAll') : t('multi.selectAll')}
        </button>
      </div>

      <ul className="max-h-72 overflow-y-auto overscroll-contain rounded-control border border-furrow bg-fleece">
        {visible.length === 0 ? (
          <li className="px-3 py-4 text-center text-sm text-lichen">{t('multi.noMatch')}</li>
        ) : (
          visible.map((a) => {
            const checked = value.has(a.id);
            return (
              <li key={a.id} className="border-b border-furrow last:border-b-0">
                <label
                  className={`flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 ${checked ? 'bg-olive-wash/60' : 'hover-lift'}`}
                >
                  <input type="checkbox" value={a.id} checked={checked} onChange={() => toggle(a.id)} className="size-5 shrink-0 accent-olive" />
                  <span className="min-w-0 flex-1 break-words font-medium text-soil">{a.description}</span>
                  <EarTag category={a.category} className="shrink-0" />
                </label>
              </li>
            );
          })
        )}
      </ul>

      <p className="num text-sm text-bark" aria-live="polite">
        {allSelected ? t('multi.allSelected') : t('multi.selected', { count: value.size })}
      </p>
      {error ? (
        <p id={`${groupId}-err`} className="text-sm text-rust">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
