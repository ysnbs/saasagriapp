import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../lib/format.js';
import { EarTag } from './ui/EarTag.jsx';
import { EtatBadge } from './ui/EtatBadge.jsx';

/**
 * Animals as a table on md+ and as stacked cards on phones.
 * `renderActions(animal)` supplies the row's buttons, so the home page and the archive
 * can offer different actions without flags on this component.
 * `showSale` adds the sale price and date (archive page).
 */
function AnimalTable({ animals, renderActions, caption, showSale = false }) {
  const { t } = useTranslation();
  const fmt = useFormat();

  return (
    <>
      <div className="hidden overflow-hidden rounded-card border border-furrow bg-fleece md:block">
        <table className="w-full border-collapse text-start">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr className="border-b border-furrow bg-trough/50 text-sm text-bark">
              <th scope="col" className="px-4 py-3 text-start font-medium">{t('animal.description')}</th>
              <th scope="col" className="px-3 py-3 text-start font-medium">{t('animal.category')}</th>
              <th scope="col" className="px-3 py-3 text-start font-medium">{t('animal.sex')}</th>
              <th scope="col" className="px-3 py-3 text-start font-medium">{t('animal.etat')}</th>
              <th scope="col" className="px-3 py-3 text-start font-medium">{t('animal.etatChangedAt')}</th>
              <th scope="col" className="px-3 py-3 text-end font-medium">{t('animal.prix')}</th>
              {showSale ? <th scope="col" className="px-3 py-3 text-end font-medium">{t('animal.prixVente')}</th> : null}
              <th scope="col" className="px-3 py-3 text-start font-medium">{t('animal.createdAt')}</th>
              <th scope="col" className="px-4 py-3 text-end font-medium">
                <span className="sr-only">{t('common.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody className="stagger">
            {animals.map((a) => (
              <tr key={a.id} className="border-b border-furrow last:border-b-0 hover-lift">
                <th scope="row" className="px-4 py-2 text-start font-semibold text-soil">{a.description}</th>
                <td className="px-3 py-2"><EarTag category={a.category} /></td>
                <td className="px-3 py-2 text-bark">{t(`enum.sex.${a.sex}`)}</td>
                <td className="px-3 py-2"><EtatBadge etat={a.etat} /></td>
                <td className="num px-3 py-2 text-bark whitespace-nowrap">{fmt.date(a.etat_changed_at)}</td>
                <td className="num px-3 py-2 text-end text-bark whitespace-nowrap">{fmt.price(a.prix_achat)}</td>
                {showSale ? (
                  <td className="num px-3 py-2 text-end whitespace-nowrap">
                    {a.etat === 'vendu' ? (
                      <>
                        <span className="text-soil">{fmt.price(a.prix_vente)}</span>
                        <span className="block text-xs text-lichen">{fmt.date(a.date_vente)}</span>
                      </>
                    ) : (
                      <span className="text-lichen">—</span>
                    )}
                  </td>
                ) : null}
                <td className="num px-3 py-2 text-lichen whitespace-nowrap">{fmt.date(a.created_at)}</td>
                <td className="px-2 py-1">
                  <div className="flex justify-end gap-0.5">{renderActions(a)}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="stagger scroll-reveal flex flex-col gap-3 md:hidden" aria-label={caption}>
        {animals.map((a) => (
          <li key={a.id} className="tile flex flex-col gap-3 rounded-card border border-furrow bg-fleece p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-lg leading-snug font-semibold break-words text-soil">{a.description}</p>
                <p className="text-sm text-bark">
                  {t(`enum.sex.${a.sex}`)}
                  {a.prix_achat !== null && a.prix_achat !== undefined ? <span className="num"> · {fmt.price(a.prix_achat)}</span> : null}
                </p>
              </div>
              <EarTag category={a.category} className="shrink-0" />
            </div>
            {showSale && a.etat === 'vendu' ? (
              <p className="num text-sm text-bark">
                {t('animal.prixVente')} : <span className="font-semibold text-soil">{fmt.price(a.prix_vente)}</span> · {fmt.date(a.date_vente)}
              </p>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <EtatBadge etat={a.etat} />
                {a.etat_changed_at ? (
                  <span className="num text-sm text-bark">{t('animal.etatSince', { date: fmt.date(a.etat_changed_at) })}</span>
                ) : null}
              </span>
              <span className="num shrink-0 text-sm text-lichen">{t('animal.createdAt')} {fmt.date(a.created_at)}</span>
            </div>
            <div className="-mx-2 -mb-2 flex flex-wrap gap-1 border-t border-furrow pt-2">{renderActions(a)}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default memo(AnimalTable);
