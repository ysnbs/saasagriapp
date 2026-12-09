import { useTranslation } from 'react-i18next';
import { useResource } from '../lib/useResource.js';
import { useFormat } from '../lib/format.js';
import { AnimatedNumber, Tile } from '../components/StatsCards.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { ErrorState, Loading } from '../components/ui/States.jsx';

const PERIODS = ['all', 'year', 'month'];

/** One line of a period card: label, count underneath, amount at the end. */
function Line({ label, count, amount, sign }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-furrow py-2.5 last:border-b-0">
      <div className="flex min-w-0 flex-col">
        <span className="font-medium text-soil">{label}</span>
        <span className="text-sm text-lichen">{count}</span>
      </div>
      <span className="num shrink-0 text-end font-semibold text-soil">
        {sign}
        {amount}
      </span>
    </div>
  );
}

function PeriodCard({ title, data }) {
  const { t } = useTranslation();
  const fmt = useFormat();
  const positive = data.resultat >= 0;
  return (
    <Tile className="gap-1">
      <h2 className="text-lg font-semibold text-soil">{title}</h2>
      <div className="flex flex-col">
        <Line label={t('bilan.ventes')} count={t('bilan.ventesCount', { count: data.counts.ventes })} amount={<AnimatedNumber value={data.ventes} format={fmt.price} />} sign="+ " />
        <Line label={t('bilan.achats')} count={t('bilan.achatsCount', { count: data.counts.achats })} amount={<AnimatedNumber value={data.achats} format={fmt.price} />} sign="− " />
        <Line
          label={t('bilan.evenements')}
          count={t('bilan.evenementsCount', { count: data.counts.evenements })}
          amount={<AnimatedNumber value={data.evenements} format={fmt.price} />}
          sign="− "
        />
      </div>
      <div className={`mt-2 flex items-center justify-between gap-3 rounded-control px-3 py-3 transition-colors duration-300 ${positive ? 'bg-olive-wash' : 'bg-rust-wash'}`}>
        <div className="flex flex-col">
          <span className="font-semibold text-soil">{t('bilan.resultat')}</span>
          <span className="text-xs text-bark">{t('bilan.resultatHint')}</span>
        </div>
        <span className={`num text-xl font-bold ${positive ? 'text-olive-deep' : 'text-rust'}`}>
          <AnimatedNumber value={data.resultat} format={fmt.price} />
        </span>
      </div>
    </Tile>
  );
}

export default function Bilan() {
  const { t } = useTranslation();
  const fmt = useFormat();
  const bilan = useResource('/bilan');
  const now = new Date();
  const titles = {
    all: t('bilan.all'),
    year: t('bilan.year', { year: now.getFullYear() }),
    month: t('bilan.month', { month: new Intl.DateTimeFormat(fmt.locale, { month: 'long' }).format(now) }),
  };

  return (
    <>
      <PageHeader title={t('bilan.title')} subtitle={t('bilan.subtitle')} />
      {bilan.error ? (
        <ErrorState error={bilan.error} onRetry={bilan.reload} />
      ) : !bilan.data ? (
        <Loading />
      ) : (
        <>
          <section aria-label={t('bilan.title')} className="stagger grid gap-4 lg:grid-cols-3">
            {PERIODS.map((p) => (
              <PeriodCard key={p} title={titles[p]} data={bilan.data[p]} />
            ))}
          </section>
          <p className="text-sm text-lichen">{t('bilan.note')}</p>
        </>
      )}
    </>
  );
}
