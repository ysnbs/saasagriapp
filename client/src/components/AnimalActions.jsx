import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, buttonClass } from './ui/Button.jsx';

/** Row actions for an animal. Naissances only exists for females. */
export default function AnimalActions({ animal, onEdit, onDelete, links = true }) {
  const { t } = useTranslation();
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => onEdit(animal)}>
        {t('common.edit')}
      </Button>
      {links ? (
        <Link to={`/vaccinations?animal=${animal.id}`} className={buttonClass('ghost', 'sm')}>
          {t('animal.vaccinations')}
        </Link>
      ) : null}
      {links && animal.sex === 'F' ? (
        <Link to={`/naissances?mere=${animal.id}`} className={buttonClass('ghost', 'sm')}>
          {t('animal.naissances')}
        </Link>
      ) : null}
      <Button variant="danger-ghost" size="sm" onClick={() => onDelete(animal)}>
        {t('common.delete')}
      </Button>
    </>
  );
}
