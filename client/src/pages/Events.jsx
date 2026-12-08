import { useTranslation } from 'react-i18next';
import { useResource } from '../lib/useResource.js';
import EventForm from '../components/EventForm.jsx';
import { Ledger, LedgerEntry } from '../components/Ledger.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { EmptyState, ErrorState, Loading } from '../components/ui/States.jsx';

export default function Events() {
  const { t } = useTranslation();
  const list = useResource('/events');

  return (
    <>
      <PageHeader title={t('events.title')} subtitle={t('events.subtitle')} />
      <EventForm onCreated={list.reload} />
      {list.error ? (
        <ErrorState error={list.error} onRetry={list.reload} />
      ) : !list.data ? (
        <Loading />
      ) : list.data.length === 0 ? (
        <EmptyState title={t('events.empty')} hint={t('events.emptyHint')} />
      ) : (
        <Ledger label={t('events.title')}>
          {list.data.map((ev) => (
            <LedgerEntry key={ev.id} date={ev.date}>
              <p className="whitespace-pre-line text-soil">{ev.description}</p>
            </LedgerEntry>
          ))}
        </Ledger>
      )}
    </>
  );
}
