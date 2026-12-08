import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import { errorMessage } from '../lib/errors.js';
import { todayISO } from '../lib/format.js';
import { useResource } from '../lib/useResource.js';
import { Modal, ModalBody, ModalFooter } from './ui/Modal.jsx';
import { Field, Input } from './ui/Field.jsx';
import { Button } from './ui/Button.jsx';
import { ErrorState, Loading } from './ui/States.jsx';
import { useToast } from './ui/Toast.jsx';
import AnimalMultiSelect from './AnimalMultiSelect.jsx';

/** Modal to record a vaccination for some or all active animals. */
export default function VaccinationForm({ open, onClose, onSaved, preselectId }) {
  const { t } = useTranslation();
  const toast = useToast();
  const formId = useId();
  const animals = useResource('/animals?scope=active');
  const [date, setDate] = useState(todayISO);
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState(() => new Set(preselectId ? [preselectId] : []));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    const list = animals.data ?? [];
    // Ignore a preselected id that is no longer in the active herd.
    const ids = list.filter((a) => selected.has(a.id)).map((a) => a.id);
    const found = {};
    if (!date) found.date = t('common.required');
    if (!description.trim()) found.description = t('common.required');
    if (ids.length === 0) found.animals = t('vacc.pickAnimals');
    setErrors(found);
    if (Object.keys(found).length) return;

    // Always send the explicit ids the user saw, never `all: true`: an animal added
    // elsewhere since the form opened must not be vaccinated without being shown.
    const body = { date, description: description.trim(), animal_ids: ids };
    setSubmitError('');
    setBusy(true);
    try {
      await api.post('/vaccinations', body);
      toast.success(t('vacc.created'));
      onSaved();
    } catch (err) {
      // Shown inline: toasts sit under the modal's top layer and would be hidden.
      setSubmitError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={t('vacc.add')}>
      <form id={formId} onSubmit={onSubmit} noValidate className="contents">
        <ModalBody>
          <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
            <Field label={t('common.date')} error={errors.date}>
              {(a11y) => <Input {...a11y} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />}
            </Field>
            <Field label={t('common.description')} error={errors.description}>
              {(a11y) => (
                <Input
                  {...a11y}
                  required
                  maxLength={200}
                  placeholder={t('vacc.descriptionPlaceholder')}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              )}
            </Field>
          </div>
          {animals.error ? (
            <ErrorState error={animals.error} onRetry={animals.reload} />
          ) : !animals.data ? (
            <Loading />
          ) : (
            <AnimalMultiSelect
              animals={animals.data}
              value={selected}
              onChange={setSelected}
              label={t('vacc.animals')}
              error={errors.animals}
            />
          )}
          {submitError ? (
            <p role="alert" className="rounded-control bg-rust-wash px-3 py-2 text-sm text-rust">
              {submitError}
            </p>
          ) : null}
        </ModalBody>
        <ModalFooter>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" busy={busy} disabled={!animals.data || animals.data.length === 0}>
            {busy ? t('common.saving') : t('common.save')}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
