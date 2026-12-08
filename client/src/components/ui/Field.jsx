import { useId } from 'react';
import { useTranslation } from 'react-i18next';

const control =
  'w-full min-h-11 rounded-control bg-trough border border-furrow px-3 text-base text-soil placeholder:text-lichen ' +
  'focus:outline-none focus-visible:outline-2 focus-visible:outline-olive focus-visible:outline-offset-0 focus:bg-fleece ' +
  'aria-[invalid=true]:border-rust aria-[invalid=true]:bg-rust-wash/40 disabled:opacity-60';

/**
 * Label + control + hint/error. The control is passed as a render function
 * receiving the a11y props so any input type can be used.
 */
export function Field({ label, hint, error, optional = false, className = '', children }) {
  const { t } = useTranslation();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-medium text-bark">
        {label}
        {optional ? <span className="font-normal text-lichen"> ({t('common.optional')})</span> : null}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {error ? (
        <p id={errorId} className="text-sm text-rust">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-lichen">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ className = '', ...props }) {
  return <input className={`${control} ${className}`} {...props} />;
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={`${control} appearance-auto pe-2 ${className}`} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={`${control} py-2 min-h-24 ${className}`} {...props} />;
}
