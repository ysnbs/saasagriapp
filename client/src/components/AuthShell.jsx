import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import Ambient from './Ambient.jsx';
import { Icon } from './ui/Icon.jsx';

const FEATURES = [
  ['syringe', 'nav.vaccinations'],
  ['sprout', 'nav.naissances'],
  ['chart', 'nav.bilan'],
];

/** Login / sign-up frame: brand panel on the start side, the form on the other. */
export default function AuthShell({ children }) {
  const { t } = useTranslation();
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <Ambient />
      <aside className="hero m-3 flex min-h-56 flex-col justify-between gap-8 p-7 sm:p-10 lg:m-4 lg:min-h-0">
        <div className="page-enter flex items-center gap-3">
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-white/15 text-straw backdrop-blur-sm">
            <Icon name="leaf" className="size-6" />
          </span>
          <span className="text-xl font-bold">{t('app.name')}</span>
        </div>
        <div className="stagger flex max-w-md flex-col gap-3">
          <p className="text-[2rem] leading-tight font-bold sm:text-[2.5rem]">{t('login.heroTitle')}</p>
          <p className="text-white/80 sm:text-lg">{t('login.heroText')}</p>
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">
            {FEATURES.map(([icon, key]) => (
              <li key={icon} className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 backdrop-blur-sm">
                <Icon name={icon} className="size-4 text-straw" />
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex flex-col">
        <div className="flex justify-end px-4 py-3">
          <LanguageSwitcher />
        </div>
        <div className="flex flex-1 items-start justify-center px-4 pt-[4vh] pb-12 lg:items-center lg:pt-0">
          <div className="page-enter w-full max-w-sm">{children}</div>
        </div>
      </div>
    </main>
  );
}
