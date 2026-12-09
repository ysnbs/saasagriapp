import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { Loading } from '../components/ui/States.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { useToast } from '../components/ui/Toast.jsx';

const MIN_PASSWORD = 6; // Supabase's default minimum

function signupError(err, t) {
  const msg = err?.message ?? '';
  if (err?.code === 'user_already_exists' || /already registered|already exists/i.test(msg)) return t('signup.exists');
  if (err?.code === 'weak_password' || /password/i.test(msg)) return t('signup.weak', { count: MIN_PASSWORD });
  if (err?.code === 'over_email_send_rate_limit' || err?.status === 429) return t('signup.rateLimit');
  if (err?.code === 'signup_disabled' || /signups not allowed/i.test(msg)) return t('signup.disabled');
  if (/invalid/i.test(msg) && /email/i.test(msg)) return t('signup.badEmail');
  return t('signup.error');
}

/** Shown after sign-up when Supabase requires the address to be confirmed first. */
function CheckInbox({ email, onBack }) {
  const { t } = useTranslation();
  const { resendConfirmation } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function resend() {
    setBusy(true);
    const { error } = await resendConfirmation(email);
    setBusy(false);
    if (error) toast.error(signupError(error, t));
    else toast.success(t('signup.resent'));
  }

  return (
    <div className="stagger flex flex-col items-start gap-4">
      <span className="icon-chip size-14 bg-olive-wash text-olive-deep">
        <Icon name="check" className="size-7" />
      </span>
      <h1 className="text-[1.9375rem] leading-tight font-semibold">{t('signup.checkTitle')}</h1>
      <p className="text-bark">
        {t('signup.checkBody')} <span dir="ltr" className="font-semibold text-soil">{email}</span>
      </p>
      <p className="text-sm text-lichen">{t('signup.checkHint')}</p>
      <div className="flex w-full flex-col gap-2 pt-2">
        <Link to="/login" className="press inline-flex min-h-11 items-center justify-center rounded-control bg-olive px-4 font-medium text-white btn-primary hover:bg-olive-deep">
          {t('signup.toLogin')}
        </Link>
        <Button variant="ghost" busy={busy} onClick={resend}>
          {t('signup.resend')}
        </Button>
        <Button variant="ghost" onClick={onBack}>
          {t('signup.otherEmail')}
        </Button>
      </div>
    </div>
  );
}

export default function Signup() {
  const { t } = useTranslation();
  const { ready, session, signUp } = useAuth();
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState(null);

  if (!ready) return <Loading />;
  if (session) return <Navigate to="/" replace />;

  async function onSubmit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    const confirm = String(form.get('confirm'));
    const next = {};
    if (password.length < MIN_PASSWORD) next.password = t('signup.weak', { count: MIN_PASSWORD });
    if (confirm !== password) next.confirm = t('signup.mismatch');
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const { data, error } = await signUp(email, password);
      if (error) {
        setFormError(signupError(error, t));
        return;
      }
      // With "confirm email" on, an existing address comes back as a user with no identities.
      if (data.user && data.user.identities?.length === 0) {
        setFormError(t('signup.exists'));
        return;
      }
      // No session means the address must be confirmed first; with a session the auth
      // listener logs the user in and this page redirects home.
      if (!data.session) setSentTo(email);
    } catch {
      setFormError(t('signup.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      {sentTo ? (
        <CheckInbox email={sentTo} onBack={() => setSentTo(null)} />
      ) : (
        <div className="stagger flex flex-col">
          <div className="mb-8 flex flex-col gap-3">
            <h1 className="text-[1.9375rem] leading-tight font-semibold">{t('signup.title')}</h1>
            <p className="text-bark">{t('signup.subtitle')}</p>
          </div>
          <form onSubmit={onSubmit} className="flex flex-col gap-5">
            <Field label={t('login.email')}>
              {(a11y) => <Input {...a11y} name="email" type="email" autoComplete="email" inputMode="email" dir="ltr" required />}
            </Field>
            <Field label={t('login.password')} hint={t('signup.passwordHint', { count: MIN_PASSWORD })} error={errors.password}>
              {(a11y) => <Input {...a11y} name="password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} dir="ltr" required />}
            </Field>
            <Field label={t('signup.confirm')} error={errors.confirm}>
              {(a11y) => <Input {...a11y} name="confirm" type="password" autoComplete="new-password" dir="ltr" required />}
            </Field>
            {formError ? (
              <p role="alert" className="rounded-control bg-rust-wash px-3 py-2 text-sm text-rust">
                {formError}
              </p>
            ) : null}
            <Button type="submit" busy={busy} className="w-full">
              {busy ? t('signup.submitting') : t('signup.submit')}
            </Button>
          </form>
          <p className="mt-6 text-center text-bark">
            {t('signup.haveAccount')}{' '}
            <Link to="/login" className="font-semibold text-olive underline-offset-4 hover:underline">
              {t('signup.toLogin')}
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}
