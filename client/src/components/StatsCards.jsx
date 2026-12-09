import { useTranslation } from 'react-i18next';
import { useFormat } from '../lib/format.js';
import { EarTag } from './ui/EarTag.jsx';
import { CATEGORIES } from '../lib/enums.js';
import { useCountUp } from '../lib/motion.js';

const SEGMENT_TONE = { brebis: 'bg-straw', veau: 'bg-slate', vendu: 'bg-bark', mort: 'bg-rust' };

/** Proportional bar with a legend; each segment is labelled with text, not colour alone. */
export function ShareBar({ label, segments }) {
  const { number } = useFormat();
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="bar-reveal flex h-3 overflow-hidden rounded-full bg-trough" role="img" aria-label={`${label}: ${segments.map((s) => `${s.label} ${s.value}`).join(', ')}`}>
        {total > 0
          ? segments.map((s) =>
              s.value > 0 ? (
                <span key={s.key} className={`${SEGMENT_TONE[s.key]} h-full first:rounded-s-full last:rounded-e-full`} style={{ width: `${(s.value / total) * 100}%` }} />
              ) : null,
            )
          : null}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-bark">
        {segments.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className={`size-2.5 rounded-full ${SEGMENT_TONE[s.key]}`} aria-hidden="true" />
            <span>{s.label}</span>
            <span className="num font-semibold text-soil">{number(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Tile({ className = '', children }) {
  return <div className={`tile flex flex-col gap-3 rounded-card border border-furrow bg-fleece p-4 ${className}`}>{children}</div>;
}

/** A count that rolls to its new value, so changes after an edit are noticed. */
export function AnimatedNumber({ value, format }) {
  const { number } = useFormat();
  return (format ?? number)(useCountUp(value));
}

export function HeroTile({ label, value, className = '', children }) {
  return (
    <Tile className={`justify-between gap-6 p-5 ${className}`}>
      <div className="flex flex-col gap-1">
        <span className="font-medium text-bark">{label}</span>
        <span className="num text-hero font-semibold text-soil">
          <AnimatedNumber value={value} />
        </span>
      </div>
      {children}
    </Tile>
  );
}

/** "Femelles 12 · Mâles 3" under a category count. */
function SplitLine({ items }) {
  const { number } = useFormat();
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {items.map((it) => (
        <div key={it.label} className="flex items-baseline gap-1.5">
          <dt className="text-lichen">{it.label}</dt>
          <dd className="num font-semibold text-soil">{number(it.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CategoryTile({ category, value, split }) {
  const { t } = useTranslation();
  return (
    <Tile>
      <div className="flex items-center justify-between gap-2">
        <EarTag category={category}>{t(`enum.categoryPlural.${category}`)}</EarTag>
        <span className="num text-[1.5625rem] leading-none font-semibold">
        <AnimatedNumber value={value} />
      </span>
      </div>
      <SplitLine items={split} />
    </Tile>
  );
}

function CountTile({ label, value }) {
  return (
    <Tile>
      <span className="font-medium text-bark">{label}</span>
      <span className="num text-[1.5625rem] leading-none font-semibold">
        <AnimatedNumber value={value} />
      </span>
    </Tile>
  );
}

export function StatsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-hidden="true">
      <div className="skeleton col-span-2 h-44 rounded-card lg:row-span-2 lg:h-auto" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="skeleton h-28 rounded-card" />
      ))}
    </div>
  );
}

/** Home stats: the herd count leads; category and lactation tiles follow. */
export default function StatsCards({ stats }) {
  const { t } = useTranslation();
  const byCategory = stats.byCategory ?? {};
  const bySex = stats.byCategorySex ?? {};
  return (
    <section aria-label={t('stats.total')} className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
      <HeroTile label={t('stats.total')} value={stats.total ?? 0} className="col-span-2 lg:row-span-2">
        <ShareBar
          label={t('stats.share')}
          segments={CATEGORIES.map((c) => ({ key: c, label: t(`enum.categoryPlural.${c}`), value: byCategory[c] ?? 0 }))}
        />
      </HeroTile>
      {CATEGORIES.map((c) => (
        <CategoryTile
          key={c}
          category={c}
          value={byCategory[c] ?? 0}
          split={[
            { label: t('enum.sexPlural.F'), value: bySex[c]?.F ?? 0 },
            { label: t('enum.sexPlural.M'), value: bySex[c]?.M ?? 0 },
          ]}
        />
      ))}
      <CountTile label={t('stats.enceinte')} value={stats.enceinte ?? 0} />
      <CountTile label={t('stats.allaitante')} value={stats.allaitante ?? 0} />
    </section>
  );
}
