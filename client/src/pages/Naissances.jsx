import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResource } from '../lib/useResource.js';
import { useFilterAnimal } from '../lib/useFilterAnimal.js';
import FilterBanner from '../components/FilterBanner.jsx';
import { Ledger, LedgerEntry } from '../components/Ledger.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { EarTag } from '../components/ui/EarTag.jsx';
import { buttonClass } from '../components/ui/Button.jsx';
import { EmptyState, ErrorState, Loading } from '../components/ui/States.jsx';

export default function Naissances() {
  const { t } = useTranslation();
  const filter = useFilterAnimal('mere');
  const list = useResource(filter.id ? `/naissances?mere=${filter.id}` : '/naissances');

  return (
    <>
      <PageHeader title={t('naiss.title')} subtitle={t('naiss.subtitle')} />

      {filter.id ? (
        <FilterBanner
          animal={filter.animal}
          text={filter.animal ? t('naiss.forMother', { name: filter.animal.description }) : filter.error ? t('common.animalNotFound') : t('common.loading')}
          clearTo="/naissances"
        />
      ) : null}

      {list.error ? (
        <ErrorState error={list.error} onRetry={list.reload} />
      ) : !list.data ? (
        <Loading />
      ) : list.data.length === 0 ? (
        <EmptyState title={t('naiss.empty')} hint={filter.id ? t('naiss.emptyForMother') : t('naiss.emptyHint')}>
          <Link to="/" className={buttonClass('secondary')}>
            {t('nav.home')}
          </Link>
        </EmptyState>
      ) : (
        <Ledger label={t('naiss.title')}>
          {list.data.map((n) => {
            const children = n.descendants ?? [];
            const count = n.nombre_descendants ?? children.length;
            return (
              <LedgerEntry key={n.id} date={n.date}>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-sm text-lichen">{t('naiss.mother')}</span>
                  <span className="text-lg font-semibold text-soil">{n.mere?.description ?? '—'}</span>
                  <span className="num text-sm font-medium text-bark">{t('naiss.children', { count })}</span>
                </div>
                {children.length > 0 ? (
                  <ul className="flex flex-wrap gap-2">
                    {children.map((c) => (
                      <li key={c.id}>
                        <EarTag category={c.category}>
                          {c.description}
                          <span className="font-normal opacity-80">{t(`enum.sex.${c.sex}`)}</span>
                        </EarTag>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </LedgerEntry>
            );
          })}
        </Ledger>
      )}
    </>
  );
}
