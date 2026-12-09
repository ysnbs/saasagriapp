import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth.jsx';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { Loading } from '../components/ui/States.jsx';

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
    <main className="flex min-h-dvh flex-col">
      <div className="flex justify-end px-4 py-3">
        <LanguageSwitcher />
      </div>
      <div className="flex flex-1 items-start justify-center px-4 pt-[8vh] pb-12">
        <div className="stagger w-full max-w-sm">
          <div className="mb-8 flex flex-col gap-3">
            <span className="ear-tag self-start text-base" data-category="brebis">
              {t('app.name')}
            </span>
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
    </main>
  );
}
