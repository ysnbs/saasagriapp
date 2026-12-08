import { useTranslation } from 'react-i18next';
import { Field, Input, Select } from './ui/Field.jsx';
import { EarTag } from './ui/EarTag.jsx';
import { CATEGORIES, MAX_DESCENDANTS, SEXES } from '../lib/enums.js';
import { todayISO } from '../lib/format.js';

export function makeChild(n, mother, t) {
  return {
    key: `${Date.now()}-${n}-${Math.random().toString(36).slice(2, 7)}`,
    description: t('birth.childName', { n, mother: mother.description.trim() || '…' }),
    sex: 'F',
    category: mother.category,
  };
}

/** Renames newborns still carrying the default name built from the old mother description. */
export function renameDefaultChildren(birth, oldMother, newMother, t) {
  const name = (n, m) => t('birth.childName', { n, mother: m.trim() || '…' });
  return {
    ...birth,
    children: birth.children.map((c, i) =>
      c.description === name(i + 1, oldMother) ? { ...c, description: name(i + 1, newMother) } : c),
  };
}

export function initialBirth(mother, t) {
  return { date: todayISO(), count: '1', children: [makeChild(1, mother, t)] };
}

/** Resize the children list to `count`, keeping rows the farmer already filled in. */
function resize(children, count, mother, t) {
  if (count <= children.length) return children.slice(0, count);
  const extra = [];
  for (let i = children.length; i < count; i++) extra.push(makeChild(i + 1, mother, t));
  return [...children, ...extra];
}

/**
 * Shown in AnimalForm when a female becomes "allaitante" (new or edited animal): records the birth and
 * one row per newborn (description, sex, category defaulting to the mother's).
 */
export default function BirthSection({ value, onChange, mother, errors = {} }) {
  const { t } = useTranslation();

  function setCount(raw) {
    const n = Number.parseInt(raw, 10);
    const next = { ...value, count: raw };
    if (Number.isInteger(n) && n >= 1 && n <= MAX_DESCENDANTS) next.children = resize(value.children, n, mother, t);
    onChange(next);
  }

  function setChild(index, patch) {
    onChange({ ...value, children: value.children.map((c, i) => (i === index ? { ...c, ...patch } : c)) });
  }

  return (
    <fieldset className="fade-in flex flex-col gap-4 rounded-card border border-straw/60 bg-straw-wash/50 p-4">
      <legend className="px-1 text-lg font-semibold text-soil">{t('birth.title')}</legend>
      <p className="-mt-2 text-sm text-bark">{t('birth.hint')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('birth.date')} error={errors.date}>
          {(a11y) => (
            <Input {...a11y} type="date" required max={todayISO()} value={value.date} onChange={(e) => onChange({ ...value, date: e.target.value })} />
          )}
        </Field>
        <Field label={t('birth.count')} hint={t('birth.countHint')} error={errors.count}>
          {(a11y) => (
            <Input
              {...a11y}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_DESCENDANTS}
              step={1}
              required
              className="num"
              value={value.count}
              onChange={(e) => setCount(e.target.value)}
            />
          )}
        </Field>
      </div>

      <ol className="flex flex-col gap-3">
        {value.children.map((child, i) => (
          <li key={child.key} className="fade-in flex flex-col gap-3 rounded-card border border-furrow bg-fleece p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-bark">{t('birth.child', { n: i + 1 })}</span>
              <EarTag category={child.category} />
            </div>
            <Field label={t('animal.description')} error={errors.children?.[i]}>
              {(a11y) => <Input {...a11y} required value={child.description} onChange={(e) => setChild(i, { description: e.target.value })} />}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('animal.sex')}>
                {(a11y) => (
                  <Select {...a11y} value={child.sex} onChange={(e) => setChild(i, { sex: e.target.value })}>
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
                  <Select {...a11y} value={child.category} onChange={(e) => setChild(i, { category: e.target.value })}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {t(`enum.category.${c}`)}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          </li>
        ))}
      </ol>
    </fieldset>
  );
}
