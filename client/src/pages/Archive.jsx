import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useResource } from '../lib/useResource.js';
import { useAnimalEditing } from '../lib/useAnimalEditing.js';
import { CATEGORIES } from '../lib/enums.js';
import { CategoryTile, HeroTile, ShareBar, StatsSkeleton } from '../components/StatsCards.jsx';
import AnimalTable from '../components/AnimalTable.jsx';
import AnimalActions from '../components/AnimalActions.jsx';
import AnimalDialogs from '../components/AnimalDialogs.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { EmptyState, ErrorState, Loading } from '../components/ui/States.jsx';

const OUT_ETATS = ['vendu', 'mort'];

function ArchiveStats({ stats }) {
  const { t } = useTranslation();
  const byEtat = stats.byEtat ?? {};
  const byCategory = stats.byCategory ?? {};
  const byCatEtat = stats.byCategoryEtat ?? {};
  return (
    <section aria-label={t('archive.total')} className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
      <HeroTile label={t('archive.total')} value={stats.total ?? 0} className="col-span-2">
        <ShareBar label={t('archive.byEtat')} segments={OUT_ETATS.map((e) => ({ key: e, label: t(`enum.etat.${e}`), value: byEtat[e] ?? 0 }))} />
      </HeroTile>
      {CATEGORIES.map((c) => (
        <CategoryTile
          key={c}
          category={c}
          value={byCategory[c] ?? 0}
          split={OUT_ETATS.map((e) => ({ label: t(`enum.etat.${e}`), value: byCatEtat[c]?.[e] ?? 0 }))}
        />
      ))}
    </section>
  );
}

export default function Archive() {
  const { t } = useTranslation();
  const stats = useResource('/stats/archive');
  const animals = useResource('/animals?scope=archive');

  const reloadStats = stats.reload;
  const reloadAnimals = animals.reload;
  const reloadAll = useCallback(() => {
    reloadStats();
    reloadAnimals();
  }, [reloadStats, reloadAnimals]);
  const editingState = useAnimalEditing(reloadAll);
  const { openEdit, askDelete } = editingState;
  const renderActions = useCallback(
    (a) => <AnimalActions animal={a} onEdit={openEdit} onDelete={askDelete} links={false} />,
    [openEdit, askDelete],
  );

  const list = animals.data;
  return (
    <>
      <PageHeader title={t('archive.title')} subtitle={t('archive.subtitle')} />

      {stats.error ? (
        <ErrorState error={stats.error} title={t('stats.loadError')} onRetry={stats.reload} />
      ) : stats.data ? (
        <ArchiveStats stats={stats.data} />
      ) : (
        <StatsSkeleton />
      )}

      <section className="flex flex-col gap-4" aria-labelledby="archive-table">
        <h2 id="archive-table" className="text-xl font-semibold">
          {t('archive.tableTitle')}
        </h2>
        {animals.error ? (
          <ErrorState error={animals.error} onRetry={animals.reload} />
        ) : !list ? (
          <Loading />
        ) : list.length === 0 ? (
          <EmptyState title={t('archive.empty')} hint={t('archive.emptyHint')} />
        ) : (
          <AnimalTable animals={list} renderActions={renderActions} caption={t('archive.tableTitle')} showSale />
        )}
      </section>

      <AnimalDialogs {...editingState} />
    </>
  );
}
