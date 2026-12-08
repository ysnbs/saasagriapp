import { useTranslation } from 'react-i18next';
import { LANGS } from '../i18n/index.js';

const LABELS = { fr: 'FR', ar: 'ع' };
const NAMES = { fr: 'Français', ar: 'العربية' };

/** Segmented FR / ع switch. Each option is labelled in its own language. */
export default function LanguageSwitcher({ className = '' }) {
  const { t, i18n } = useTranslation();
  const current = i18n.resolvedLanguage;
  return (
    <div role="group" aria-label={t('nav.language')} className={`inline-flex rounded-control border border-furrow-strong p-0.5 ${className}`}>
      {LANGS.map((lng) => (
        <button
          key={lng}
          type="button"
          lang={lng}
          aria-pressed={current === lng}
          aria-label={NAMES[lng]}
          onClick={() => i18n.changeLanguage(lng)}
          className={`press min-h-10 min-w-11 rounded-[4px] px-2 text-sm font-semibold cursor-pointer ${
            current === lng ? 'bg-olive text-white' : 'text-bark hover:bg-trough'
          }`}
        >
          {LABELS[lng]}
        </button>
      ))}
    </div>
  );
}
