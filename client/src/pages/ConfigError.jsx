import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import { Icon } from '../components/ui/Icon.jsx';

export default function ConfigError({ missing }) {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-5 py-10">
      <LanguageSwitcher className="self-end" />
      <div className="flex flex-col gap-4 rounded-card border border-rust/30 bg-fleece p-6" role="alert">
        <div className="flex items-center gap-3 text-rust">
          <Icon name="alert" className="size-6" />
          <h1 className="text-2xl font-semibold">{t('config.title')}</h1>
        </div>
        <p className="text-bark">{t('config.body')}</p>
        <div>
          <p className="text-sm font-medium text-soil">{t('config.missing')}</p>
          <ul className="mt-2 flex flex-col gap-1" dir="ltr">
            {missing.map((name) => (
              <li key={name}>
                <code className="rounded-control bg-trough px-2 py-1 text-sm">{name}</code>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-lichen">{t('config.hint')}</p>
      </div>
    </main>
  );
}
