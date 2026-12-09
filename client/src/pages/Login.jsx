import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth.jsx';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { Loading } from '../components/ui/States.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import Ambient from '../components/Ambient.jsx';

export default function Login() {
  const { t } = useTranslation();
  const { ready, session, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!ready) return <Loading />;
  const from = location.state?.from?.pathname ?? '/';
  if (session) return <Navigate to={from} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const { error: authError } = await signIn(String(form.get('email')).trim(), String(form.get('password')));
      if (authError) {
        setError(authError.status === 400 || /invalid/i.test(authError.message) ? t('login.invalid') : t('login.error'));
        return;
      }
      navigate(from, { replace: true });
    } catch {
      setError(t('login.error'));
    } finally {
      setBusy(false);
    }
  }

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
            {['syringe', 'sprout', 'chart'].map((i, n) => (
              <li key={i} className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 backdrop-blur-sm">
                <Icon name={i} className="size-4 text-straw" />
                {t(['nav.vaccinations', 'nav.naissances', 'nav.bilan'][n])}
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
        <div className="stagger w-full max-w-sm">
          <div className="mb-8 flex flex-col gap-3">
            <h1 className="text-[1.9375rem] leading-tight font-semibold">{t('login.title')}</h1>
            <p className="text-bark">{t('login.subtitle')}</p>
          </div>
          <form onSubmit={onSubmit} className="flex flex-col gap-5">
            <Field label={t('login.email')}>
              {(a11y) => <Input {...a11y} name="email" type="email" autoComplete="email" inputMode="email" dir="ltr" required />}
            </Field>
            <Field label={t('login.password')}>
              {(a11y) => <Input {...a11y} name="password" type="password" autoComplete="current-password" dir="ltr" required />}
            </Field>
            {error ? (
              <p role="alert" className="rounded-control bg-rust-wash px-3 py-2 text-sm text-rust">
                {error}
              </p>
            ) : null}
            <Button type="submit" busy={busy} className="w-full">
              {busy ? t('login.submitting') : t('login.submit')}
            </Button>
          </form>
        </div>
      </div>
      </div>
    </main>
  );
}
