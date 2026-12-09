import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResource } from '../lib/useResource.js';
import { useLingering } from '../lib/motion.js';
import { useFilterAnimal } from '../lib/useFilterAnimal.js';
import VaccinationForm from '../components/VaccinationForm.jsx';
import FilterBanner from '../components/FilterBanner.jsx';
import { AnimalPills, Ledger, LedgerEntry } from '../components/Ledger.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { EmptyState, ErrorState, Loading } from '../components/ui/States.jsx';

export default function Vaccinations() {
  const { t } = useTranslation();
  const filter = useFilterAnimal('animal');
  const list = useResource(filter.id ? `/vaccinations?animal=${filter.id}` : '/vaccinations');
  const [formKey, setFormKey] = useState(null);
  const shownFormKey = useLingering(formKey, 220);

  const addButton = (
    <Button onClick={() => setFormKey(Date.now())}>
      <Icon name="plus" />
      {t('vacc.add')}
    </Button>
  );

  return (
    <>
      <PageHeader title={t('vacc.title')} subtitle={t('vacc.subtitle')} actions={addButton} />

      {filter.id ? (
        <FilterBanner
          animal={filter.animal}
          text={filter.animal ? t('vacc.forAnimal', { name: filter.animal.description }) : filter.error ? t('common.animalNotFound') : t('common.loading')}
          clearTo="/vaccinations"
        />
      ) : null}

      {list.error ? (
        <ErrorState error={list.error} onRetry={list.reload} />
      ) : !list.data ? (
        <Loading />
      ) : list.data.length === 0 ? (
        <EmptyState title={t('vacc.empty')} hint={filter.id ? t('vacc.emptyForAnimal') : t('vacc.emptyHint')}>
          {addButton}
        </EmptyState>
      ) : (
        <Ledger label={t('vacc.title')}>
          {list.data.map((v) => (
            <LedgerEntry key={v.id} date={v.date}>
              <p className="text-lg font-semibold text-soil">{v.description}</p>
              <AnimalPills animals={v.animals ?? []} />
            </LedgerEntry>
          ))}
        </Ledger>
      )}

      {shownFormKey ? (
        <VaccinationForm
          key={shownFormKey}
          open={Boolean(formKey)}
          preselectId={filter.id}
          onClose={() => setFormKey(null)}
          onSaved={() => {
            setFormKey(null);
            list.reload();
          }}
        />
      ) : null}
    </>
  );
}
