/** Page title block. `actions` sits at the end edge on wide screens, below on phones. */
export function PageHeader({ title, subtitle, actions, children }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-[1.9375rem] leading-tight font-semibold text-soil">{title}</h1>
        {subtitle ? <p className="text-bark">{subtitle}</p> : null}
        {children}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
