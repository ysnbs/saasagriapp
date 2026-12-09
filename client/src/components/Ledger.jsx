import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../lib/format.js';

/** Dated register (vaccinations, births, events): date column at the start edge, entry after it. */
export function Ledger({ label, children }) {
  return (
    <ol aria-label={label} className="stagger scroll-reveal flex flex-col overflow-hidden rounded-card border border-furrow bg-fleece">
      {children}
    </ol>
  );
}

export function LedgerEntry({ date, children }) {
  const { date: fmtDate } = useFormat();
  return (
    <li className="flex flex-col gap-2 border-b border-furrow px-4 py-4 last:border-b-0 sm:flex-row sm:gap-6">
      <time dateTime={date} className="num shrink-0 text-sm font-semibold text-olive-deep sm:w-32 sm:pt-0.5">
        {fmtDate(date)}
      </time>
      <div className="flex min-w-0 flex-1 flex-col gap-2">{children}</div>
    </li>
  );
}

/** Animal names as pills; long lists collapse behind a toggle. */
export function AnimalPills({ animals, limit = 8 }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? animals : animals.slice(0, limit);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {shown.map((a) => (
        <span key={a.id} className="inline-flex min-h-7 items-center rounded-full bg-trough px-2.5 text-sm text-bark">
          {a.description}
        </span>
      ))}
      {animals.length > limit ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-olive underline-offset-4 hover:underline cursor-pointer"
          aria-expanded={expanded}
        >
          {expanded ? t('vacc.showLess') : t('vacc.showAll', { count: animals.length })}
        </button>
      ) : null}
    </div>
  );
}
