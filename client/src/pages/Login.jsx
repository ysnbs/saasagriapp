import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth.jsx';
import AuthShell from '../components/AuthShell.jsx';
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
        if (authError.code === 'email_not_confirmed' || /not confirmed/i.test(authError.message)) setError(t('login.notConfirmed'));
        else setError(authError.status === 400 || /invalid/i.test(authError.message) ? t('login.invalid') : t('login.error'));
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
    <AuthShell>
      <div className="stagger flex flex-col">
        <div className="mb-8 flex flex-col gap-3">
          <h1 className="text-[1.9375rem] leading-tight font-semibold">{t('login.title')}</h1>
          <p className="text-bark">{t('login.subtitle')}</p>
        </div>
        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field label={t('login.email')}>
            {(a11y) => <Input {...a11y} name="email" type="email" autoComplete="email" inputMode="email" dir="ltr" required />}
          </Field>
          <div className="flex flex-col gap-1.5">
            <Field label={t('login.password')}>
              {(a11y) => <Input {...a11y} name="password" type="password" autoComplete="current-password" dir="ltr" required />}
            </Field>
            <Link to="/forgot-password" className="self-end py-1 text-sm font-medium text-olive underline-offset-4 hover:underline">
              {t('login.forgot')}
            </Link>
          </div>
          {error ? (
            <p role="alert" className="rounded-control bg-rust-wash px-3 py-2 text-sm text-rust">
              {error}
            </p>
          ) : null}
          <Button type="submit" busy={busy} className="w-full">
            {busy ? t('login.submitting') : t('login.submit')}
          </Button>
        </form>
        <p className="mt-6 text-center text-bark">
          {t('login.noAccount')}{' '}
          <Link to="/signup" state={location.state} className="font-semibold text-olive underline-offset-4 hover:underline">
            {t('login.toSignup')}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
