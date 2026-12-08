import { useTranslation } from 'react-i18next';

const TONES = {
  nouveau: 'bg-trough text-bark',
  achete: 'bg-slate-wash text-slate',
  enceinte: 'bg-olive-wash text-olive-deep',
  allaitante: 'bg-straw-wash text-[#6b4f0e]',
  vendu: 'bg-bark-wash text-bark',
  mort: 'bg-rust-wash text-rust',
};

export function EtatBadge({ etat }) {
  const { t } = useTranslation();
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${TONES[etat] ?? TONES.nouveau}`}>
      {t(`enum.etat.${etat}`, etat)}
    </span>
  );
}
