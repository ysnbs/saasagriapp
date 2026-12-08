import { useTranslation } from 'react-i18next';
import AnimalForm from './AnimalForm.jsx';
import { ConfirmDialog } from './ui/ConfirmDialog.jsx';

/** The add/edit modal and delete confirmation driven by useAnimalEditing(). */
export default function AnimalDialogs({ editing, deleting, deleteBusy, closeForm, onSaved, closeDelete, confirmDelete }) {
  const { t } = useTranslation();
  return (
    <>
      {editing ? <AnimalForm key={editing.key} open animal={editing.animal} onClose={closeForm} onSaved={onSaved} /> : null}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('animal.deleteTitle')}
        body={deleting ? t('animal.deleteBody', { name: deleting.description }) : ''}
        confirmLabel={t('animal.deleteConfirm')}
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onClose={closeDelete}
      />
    </>
  );
}
