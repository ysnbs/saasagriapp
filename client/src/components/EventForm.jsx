import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import { errorMessage } from '../lib/errors.js';
import { todayISO } from '../lib/format.js';
import { Field, Input } from './ui/Field.jsx';
import { Button } from './ui/Button.jsx';
import { Icon } from './ui/Icon.jsx';
import { useToast } from './ui/Toast.jsx';

/** Inline form: two fields, so it lives on the page rather than in a modal. */
export default function EventForm({ onCreated }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [date, setDate] = useState(todayISO);
  const [description, setDescription] = useState('');
  const [prix, setPrix] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const found = {};
    if (!date) found.date = t('common.required');
    if (!description.trim()) found.description = t('common.required');
    const price = prix.trim() === '' ? null : Number(prix.replace(',', '.'));
    if (price !== null && (!Number.isFinite(price) || price < 0)) found.prix = t('animal.prixInvalid');
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await api.post('/events', { date, description: description.trim(), prix: price });
      toast.success(t('events.created'));
      setDescription('');
      setPrix('');
      onCreated();
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-card border border-furrow bg-fleece p-4" aria-labelledby="event-form-title">
      <h2 id="event-form-title" className="text-lg font-semibold">
        {t('events.formTitle')}
      </h2>
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr_10rem_auto] sm:items-start">
        <Field label={t('common.date')} error={errors.date}>
          {(a11y) => <Input {...a11y} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <Field label={t('common.description')} error={errors.description}>
          {(a11y) => (
            <Input
              {...a11y}
              required
              maxLength={500}
              placeholder={t('events.descriptionPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          )}
        </Field>
        <Field label={`${t('events.prix')} (${t('common.currency')})`} optional error={errors.prix}>
          {(a11y) => (
            <Input
              {...a11y}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              className="num"
              value={prix}
              onChange={(e) => setPrix(e.target.value)}
            />
          )}
        </Field>
        <Button type="submit" busy={busy} className="sm:mt-[1.875rem]">
          {!busy ? <Icon name="plus" /> : null}
          {t('events.add')}
        </Button>
      </div>
    </form>
  );
}
