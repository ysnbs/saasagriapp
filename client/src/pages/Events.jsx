import { useTranslation } from 'react-i18next';
import { useResource } from '../lib/useResource.js';
import { useFormat } from '../lib/format.js';
import EventForm from '../components/EventForm.jsx';
import { Ledger, LedgerEntry } from '../components/Ledger.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { EmptyState, ErrorState, Loading } from '../components/ui/States.jsx';

export default function Events() {
  const { t } = useTranslation();
  const list = useResource('/events');
  const fmt = useFormat();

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
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="whitespace-pre-line text-soil">{ev.description}</p>
                {ev.prix !== null && ev.prix !== undefined ? (
                  <span className="num shrink-0 font-semibold text-soil">{fmt.price(ev.prix)}</span>
                ) : null}
              </div>
            </LedgerEntry>
          ))}
        </Ledger>
      )}
    </>
  );
}
