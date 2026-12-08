import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { buttonClass } from './ui/Button.jsx';
import { EarTag } from './ui/EarTag.jsx';
import { Icon } from './ui/Icon.jsx';

/** "Showing only <animal>" strip with a way back to the full list. */
export default function FilterBanner({ animal, text, clearTo }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2 rounded-card border border-olive/25 bg-olive-wash/60 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2 py-1">
        {animal ? <EarTag category={animal.category} /> : null}
        <span className="font-medium text-soil">{text}</span>
      </div>
      <Link to={clearTo} className={buttonClass('ghost', 'sm', 'self-start sm:self-auto')}>
        <Icon name="close" className="size-4" />
        {t('common.clearFilter')}
      </Link>
    </div>
  );
}
