import { useTranslation } from 'react-i18next';

/** Signature element: an animal's ear tag, coloured by category. */
export function EarTag({ category, children, className = '' }) {
  const { t } = useTranslation();
  return (
    <span className={`ear-tag ${className}`} data-category={category}>
      {children ?? t(`enum.category.${category}`)}
    </span>
  );
}
