import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import { errorMessage } from '../lib/errors.js';
import { todayISO } from '../lib/format.js';
import { CATEGORIES, ETATS, FEMALE_ETATS, MAX_DESCENDANTS, SEXES } from '../lib/enums.js';
import { Modal, ModalBody, ModalFooter } from './ui/Modal.jsx';
import { Field, Input, Select } from './ui/Field.jsx';
import { Button } from './ui/Button.jsx';
import { useToast } from './ui/Toast.jsx';
import BirthSection, { initialBirth, renameDefaultChildren } from './BirthSection.jsx';

function toForm(animal) {
  return {
    description: animal?.description ?? '',
    sex: animal?.sex ?? 'F',
    category: animal?.category ?? 'brebis',
    etat: animal?.etat ?? 'nouveau',
    prix: priceText(animal?.prix_achat),
    prixVente: priceText(animal?.prix_vente),
    dateVente: animal?.date_vente ?? '',
    // Only asked when adding: afterwards the database dates every etat change itself.
    etatSince: animal ? '' : todayISO(),
  };
}

function priceText(v) {
  return v === null || v === undefined ? '' : String(v);
}

/** '' -> null, '12,5' -> 12.5 */
function parsePrice(text) {
  return text.trim() === '' ? null : Number(text.replace(',', '.'));
}

function invalidPrice(text) {
  const p = parsePrice(text);
  return p !== null && (!Number.isFinite(p) || p < 0);
}

function validate(form, birth, t) {
  const errors = {};
  if (!form.description.trim()) errors.description = t('common.required');
  if (invalidPrice(form.prix)) errors.prix = t('animal.prixInvalid');
  if (form.etatSince > todayISO()) errors.etatSince = t('animal.dateFuture');
  if (form.etat === 'vendu') {
    if (invalidPrice(form.prixVente)) errors.prixVente = t('animal.prixInvalid');
    if (!form.dateVente) errors.dateVente = t('common.required');
  }
  if (birth) {
    const b = {};
    if (!birth.date) b.date = t('common.required');
    const n = Number(birth.count);
    if (!Number.isInteger(n) || n < 1 || n > MAX_DESCENDANTS) b.count = t('birth.countInvalid');
    const children = birth.children.map((c) => (c.description.trim() ? undefined : t('common.required')));
    if (children.some(Boolean)) b.children = children;
    if (Object.keys(b).length) errors.birth = b;
  }
  return errors;
}

/**
 * Add / edit an animal in a modal. When a female is set to "allaitante" (a new animal,
 * or an existing one that was not allaitante yet), BirthSection appears and the birth
 * is sent with the POST / PUT as `naissance`.
 * Mount it with a `key` per animal so its state starts fresh each time.
 */
export default function AnimalForm({ animal, open, onClose, onSaved }) {
  const { t } = useTranslation();
  const toast = useToast();
  const formId = useId();
  const isEdit = Boolean(animal);
  const [form, setForm] = useState(() => toForm(animal));
  const [birth, setBirth] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // A birth is recorded when the animal becomes allaitante: always for a new animal,
  // and for an existing one only if it was not allaitante already.
  const becomesAllaitante = (etat) => etat === 'allaitante' && (!isEdit || animal.etat !== 'allaitante');
  const showBirth = form.sex === 'F' && becomesAllaitante(form.etat);
  const mother = { description: form.description, category: form.category };

  function update(patch) {
    // Keep the prefilled newborn names ("Petit 1 de …") in step with the mother's description.
    if (patch.description !== undefined && birth) {
      setBirth((b) => b && renameDefaultChildren(b, form.description, patch.description, t));
    }
    setForm((prev) => {
      const next = { ...prev, ...patch };
      if (next.sex === 'M' && FEMALE_ETATS.has(next.etat)) next.etat = 'nouveau';
      return next;
    });
  }

  function onEtatChange(etat) {
    // A sale date defaults to today the first time the animal is marked sold.
    update(etat === 'vendu' && !form.dateVente ? { etat, dateVente: todayISO() } : { etat });
    if (becomesAllaitante(etat) && !birth) {
      setBirth(initialBirth(mother, t));
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    const activeBirth = showBirth ? birth ?? initialBirth(mother, t) : null;
    const found = validate(form, activeBirth, t);
    setErrors(found);
    if (Object.keys(found).length) return;

    const prix = parsePrice(form.prix);
    const body = {
      description: form.description.trim(),
      sex: form.sex,
      category: form.category,
      etat: form.etat,
    };
    // The server clears the sale fields for any etat other than vendu.
    if (form.etat === 'vendu') {
      body.prix_vente = parsePrice(form.prixVente);
      body.date_vente = form.dateVente;
    }
    setBusy(true);
    setSubmitError('');
    if (activeBirth) {
      body.naissance = {
        date: activeBirth.date,
        descendants: activeBirth.children.map((c) => ({ description: c.description.trim(), sex: c.sex, category: c.category })),
      };
    }
    try {
      let result;
      if (isEdit) {
        body.prix_achat = prix;
        result = await api.put(`/animals/${animal.id}`, body);
        toast.success(activeBirth ? t('animal.updatedWithBirth', { count: activeBirth.children.length }) : t('animal.updated'));
      } else {
        if (prix !== null) body.prix_achat = prix;
        if (form.etatSince) body.etat_changed_at = form.etatSince;
        result = await api.post('/animals', body);
        toast.success(activeBirth ? t('animal.createdWithBirth', { count: activeBirth.children.length }) : t('animal.created'));
      }
      onSaved(result);
    } catch (err) {
      const msg = errorMessage(err, t);
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={isEdit ? t('animal.editTitle') : t('animal.addTitle')}>
      <form id={formId} onSubmit={onSubmit} noValidate className="contents">
        <ModalBody>
          <Field label={t('animal.description')} error={errors.description}>
            {(a11y) => (
              <Input
                {...a11y}
                autoFocus={!isEdit}
                required
                maxLength={200}
                placeholder={t('animal.descriptionPlaceholder')}
                value={form.description}
                onChange={(e) => update({ description: e.target.value })}
              />
            )}
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label={t('animal.sex')}>
              {(a11y) => (
                <Select {...a11y} value={form.sex} onChange={(e) => update({ sex: e.target.value })}>
                  {SEXES.map((s) => (
                    <option key={s} value={s}>
                      {t(`enum.sex.${s}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label={t('animal.category')}>
              {(a11y) => (
                <Select {...a11y} value={form.category} onChange={(e) => update({ category: e.target.value })}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {t(`enum.category.${c}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('animal.etat')}>
              {(a11y) => (
                <Select {...a11y} value={form.etat} onChange={(e) => onEtatChange(e.target.value)}>
                  {ETATS.map((s) => {
                    const disabled = form.sex === 'M' && FEMALE_ETATS.has(s);
                    return (
                      <option key={s} value={s} disabled={disabled}>
                        {t(`enum.etat.${s}`)}
                        {disabled ? ` (${t('animal.femaleOnly')})` : ''}
                      </option>
                    );
                  })}
                </Select>
              )}
            </Field>
            <Field label={`${t('animal.prix')} (${t('common.currency')})`} optional hint={t('animal.prixHint')} error={errors.prix}>
              {(a11y) => (
                <Input
                  {...a11y}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  className="num"
                  value={form.prix}
                  onChange={(e) => update({ prix: e.target.value })}
                />
              )}
            </Field>
          </div>

          {!isEdit ? (
            <Field label={t('animal.etatChangedAt')} optional hint={t('animal.etatSinceHint')} error={errors.etatSince}>
              {(a11y) => (
                <Input {...a11y} type="date" max={todayISO()} value={form.etatSince} onChange={(e) => update({ etatSince: e.target.value })} />
              )}
            </Field>
          ) : null}

          {form.etat === 'vendu' ? (
            <div className="fade-in grid gap-4 rounded-card border border-furrow bg-trough/40 p-4 sm:grid-cols-2">
              <Field label={`${t('animal.prixVente')} (${t('common.currency')})`} optional hint={t('animal.prixVenteHint')} error={errors.prixVente}>
                {(a11y) => (
                  <Input
                    {...a11y}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    className="num"
                    value={form.prixVente}
                    onChange={(e) => update({ prixVente: e.target.value })}
                  />
                )}
              </Field>
              <Field label={t('animal.dateVente')} error={errors.dateVente}>
                {(a11y) => (
                  <Input {...a11y} type="date" required max={todayISO()} value={form.dateVente} onChange={(e) => update({ dateVente: e.target.value })} />
                )}
              </Field>
            </div>
          ) : null}

          {showBirth ? (
            <BirthSection value={birth ?? initialBirth(mother, t)} onChange={setBirth} mother={mother} errors={errors.birth} />
          ) : null}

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
          <Button type="submit" busy={busy}>
            {busy ? t('common.saving') : t('common.save')}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
