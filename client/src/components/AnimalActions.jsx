import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, buttonClass } from './ui/Button.jsx';
import { Icon } from './ui/Icon.jsx';

/**
 * Row actions for an animal. Naissances only exists for females.
 * Icon-only (with tooltip and screen-reader label) in the md+ table, labelled on phone cards.
 */
export default function AnimalActions({ animal, onEdit, onDelete, links = true }) {
  const { t } = useTranslation();
  return (
    <>
      <Button variant="ghost" size="sm" title={t('common.edit')} onClick={() => onEdit(animal)}>
        <Icon name="edit" className="size-4" />
        <span className="md:sr-only">{t('common.edit')}</span>
      </Button>
      {links ? (
        <Link to={`/vaccinations?animal=${animal.id}`} title={t('animal.vaccinations')} className={buttonClass('ghost', 'sm')}>
          <Icon name="syringe" className="size-4" />
          <span className="md:sr-only">{t('animal.vaccinations')}</span>
        </Link>
      ) : null}
      {links && animal.sex === 'F' ? (
        <Link to={`/naissances?mere=${animal.id}`} title={t('animal.naissances')} className={buttonClass('ghost', 'sm')}>
          <Icon name="sprout" className="size-4" />
          <span className="md:sr-only">{t('animal.naissances')}</span>
        </Link>
      ) : null}
      <Button variant="danger-ghost" size="sm" title={t('common.delete')} onClick={() => onDelete(animal)}>
        <Icon name="trash" className="size-4" />
        <span className="md:sr-only">{t('common.delete')}</span>
      </Button>
    </>
  );
}
