import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResource } from '../lib/useResource.js';
import { useAnimalEditing } from '../lib/useAnimalEditing.js';
import { CATEGORIES } from '../lib/enums.js';
import StatsCards, { StatsSkeleton } from '../components/StatsCards.jsx';
import AnimalTable from '../components/AnimalTable.jsx';
import AnimalActions from '../components/AnimalActions.jsx';
import AnimalDialogs from '../components/AnimalDialogs.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { EmptyState, ErrorState, Loading } from '../components/ui/States.jsx';

function normalize(s) {
  return s.toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export default function Home() {
  const { t } = useTranslation();
  const stats = useResource('/stats');
  const animals = useResource('/animals?scope=active');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const deferredQuery = useDeferredValue(query);

  const reloadStats = stats.reload;
  const reloadAnimals = animals.reload;
  const reloadAll = useCallback(() => {
    reloadStats();
    reloadAnimals();
  }, [reloadStats, reloadAnimals]);

  const editingState = useAnimalEditing(reloadAll);
  const { openAdd, openEdit, askDelete } = editingState;

  const list = animals.data;
  const visible = useMemo(() => {
    if (!list) return [];
    const q = normalize(deferredQuery.trim());
    return list.filter((a) => (category === 'all' || a.category === category) && (!q || normalize(a.description).includes(q)));
  }, [list, deferredQuery, category]);

  const renderActions = useCallback((a) => <AnimalActions animal={a} onEdit={openEdit} onDelete={askDelete} />, [openEdit, askDelete]);

  const heroAdd = (
    <Button variant="light" onClick={openAdd}>
      <Icon name="plus" />
      {t('home.addAnimal')}
    </Button>
  );
  const addButton = (
    <Button onClick={openAdd}>
      <Icon name="plus" />
      {t('home.addAnimal')}
    </Button>
  );

  return (
    <>
      <PageHeader title={t('home.title')} actions={stats.data ? null : addButton} />

      {stats.error ? (
        <ErrorState error={stats.error} title={t('stats.loadError')} onRetry={stats.reload} />
      ) : stats.data ? (
        <StatsCards stats={stats.data} action={heroAdd} />
      ) : (
        <StatsSkeleton />
      )}

      <section className="flex flex-col gap-4" aria-labelledby="herd-title">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="herd-title" className="text-xl font-semibold">
            {t('home.herd')}
            {list ? <span className="num ms-2 text-base font-normal text-lichen">{t('home.count', { count: list.length })}</span> : null}
          </h2>
          {list && list.length > 0 ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div role="group" aria-label={t('animal.category')} className="inline-flex self-start rounded-control border border-furrow-strong p-0.5">
                {['all', ...CATEGORIES].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                    className={`press min-h-10 rounded-[4px] px-3 text-sm font-medium cursor-pointer ${
                      category === c ? 'bg-olive text-white' : 'text-bark hover:bg-trough'
                    }`}
                  >
                    {c === 'all' ? t('home.filterAll') : t(`enum.categoryPlural.${c}`)}
                  </button>
                ))}
              </div>
              <label className="relative block sm:w-72">
                <span className="sr-only">{t('common.search')}</span>
                <Icon name="search" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-lichen" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('home.searchPlaceholder')}
                  className="min-h-11 w-full rounded-control border border-furrow bg-trough ps-9 pe-3 text-base placeholder:text-lichen focus:bg-fleece"
                />
              </label>
            </div>
          ) : null}
        </div>

        {animals.error ? (
          <ErrorState error={animals.error} onRetry={animals.reload} />
        ) : !list ? (
          <Loading />
        ) : list.length === 0 ? (
          <EmptyState title={t('home.empty')} hint={t('home.emptyHint')}>
            {addButton}
          </EmptyState>
        ) : visible.length === 0 ? (
          <p className="rounded-card border border-dashed border-furrow-strong px-4 py-8 text-center text-bark">{t('home.noResults')}</p>
        ) : (
          <AnimalTable animals={visible} renderActions={renderActions} caption={t('home.herd')} />
        )}
      </section>

      <AnimalDialogs {...editingState} />
    </>
  );
}
