import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { buttonClass } from '../components/ui/Button.jsx';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-start gap-4 py-12">
      <h1 className="text-[1.9375rem] font-semibold">{t('notFound.title')}</h1>
      <Link to="/" className={buttonClass('secondary')}>
        {t('notFound.back')}
      </Link>
    </div>
  );
}
