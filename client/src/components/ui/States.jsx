import { useTranslation } from 'react-i18next';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { errorMessage } from '../../lib/errors.js';

export function Spinner({ className = 'size-5' }) {
  return (
    <span
      className={`inline-block rounded-full border-2 border-olive border-e-transparent animate-[spin_700ms_linear_infinite] ${className}`}
      aria-hidden="true"
    />
  );
}

export function Loading({ label }) {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-lichen">
      <Spinner />
      <span>{label ?? t('common.loading')}</span>
    </div>
  );
}

export function EmptyState({ title, hint, children }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-furrow-strong px-6 py-12 text-center">
      <span className="ear-tag opacity-60" data-category="brebis" aria-hidden="true">
        ·
      </span>
      <p className="text-lg font-semibold text-soil">{title}</p>
      {hint ? <p className="max-w-md text-bark">{hint}</p> : null}
      {children}
    </div>
  );
}

export function ErrorState({ error, title, onRetry }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-card border border-rust/30 bg-rust-wash/60 p-4 sm:flex-row sm:items-center">
      <Icon name="alert" className="size-5 shrink-0 text-rust" />
      <div className="flex-1">
        <p className="font-medium text-soil">{title ?? t('errors.load')}</p>
        <p className="text-sm text-bark">{errorMessage(error, t)}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      ) : null}
    </div>
  );
}
