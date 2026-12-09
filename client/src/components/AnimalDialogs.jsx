import { useTranslation } from 'react-i18next';
import AnimalForm from './AnimalForm.jsx';
import { ConfirmDialog } from './ui/ConfirmDialog.jsx';
import { useLingering } from '../lib/motion.js';

/** The add/edit modal and delete confirmation driven by useAnimalEditing(). */
export default function AnimalDialogs({ editing, deleting, deleteBusy, closeForm, onSaved, closeDelete, confirmDelete }) {
  const { t } = useTranslation();
  // Keep the last values while the closing animation plays.
  const form = useLingering(editing, 220);
  const toDelete = useLingering(deleting, 220);
  return (
    <>
      {form ? <AnimalForm key={form.key} open={Boolean(editing)} animal={form.animal} onClose={closeForm} onSaved={onSaved} /> : null}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('animal.deleteTitle')}
        body={toDelete ? t('animal.deleteBody', { name: toDelete.description }) : ''}
        confirmLabel={t('animal.deleteConfirm')}
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onClose={closeDelete}
      />
    </>
  );
}
