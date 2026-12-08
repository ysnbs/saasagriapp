import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import { errorMessage } from './errors.js';
import { useToast } from '../components/ui/Toast.jsx';

/**
 * Shared add / edit / delete state for pages that list animals.
 * `editing`: null (closed) | { animal: null } (add) | { animal } (edit).
 */
export function useAnimalEditing(onChanged) {
  const { t } = useTranslation();
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const openAdd = useCallback(() => setEditing({ animal: null, key: Date.now() }), []);
  const openEdit = useCallback((animal) => setEditing({ animal, key: `${animal.id}-${Date.now()}` }), []);
  const closeForm = useCallback(() => setEditing(null), []);
  const askDelete = useCallback((animal) => setDeleting(animal), []);
  const closeDelete = useCallback(() => setDeleting(null), []);

  const onSaved = useCallback(() => {
    setEditing(null);
    onChanged();
  }, [onChanged]);

  const confirmDelete = useCallback(async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.del(`/animals/${deleting.id}`);
      toast.success(t('animal.deleted'));
      setDeleting(null);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setDeleteBusy(false);
    }
  }, [deleting, onChanged, t, toast]);

  return { editing, deleting, deleteBusy, openAdd, openEdit, closeForm, askDelete, closeDelete, onSaved, confirmDelete };
}
