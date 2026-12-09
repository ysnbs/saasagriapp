const VARIANTS = {
  primary: 'btn-primary bg-olive text-white hover:bg-olive-deep disabled:bg-olive/50',
  light: 'bg-white text-olive-deep shadow-[0_6px_16px_-8px_rgba(0,0,0,0.45)] hover:bg-straw-wash',
  secondary: 'bg-fleece text-soil border border-furrow-strong hover:bg-trough disabled:text-lichen',
  ghost: 'text-bark hover:bg-trough hover:text-soil disabled:text-lichen',
  danger: 'bg-rust text-white hover:bg-[#8a3020] disabled:bg-rust/50',
  'danger-ghost': 'text-rust hover:bg-rust-wash disabled:text-lichen',
};

const SIZES = {
  md: 'min-h-11 px-4 text-base',
  sm: 'min-h-11 px-2.5 text-sm',
};

export function buttonClass(variant = 'primary', size = 'md', extra = '') {
  return [
    'press inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap',
    'cursor-pointer disabled:cursor-not-allowed',
    VARIANTS[variant],
    SIZES[size],
    extra,
  ].join(' ');
}

export function Button({ variant = 'primary', size = 'md', className = '', type = 'button', busy = false, children, disabled, ...rest }) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || busy} aria-busy={busy || undefined} {...rest}>
      {busy ? <span className="size-4 rounded-full border-2 border-current border-e-transparent animate-[spin_700ms_linear_infinite]" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
