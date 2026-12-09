import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { Loading } from '../components/ui/States.jsx';
import { useToast } from '../components/ui/Toast.jsx';

const MIN_PASSWORD = 6;

/** Landing page of the reset e-mail: the link signs the user in with a recovery session. */
export default function ResetPassword() {
  const { t } = useTranslation();
  const { ready, session, updatePassword } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!ready) return <Loading />;

  if (!session) {
    return (
      <AuthShell>
        <div className="stagger flex flex-col items-start gap-4">
          <h1 className="text-[1.9375rem] leading-tight font-semibold">{t('reset.invalidTitle')}</h1>
          <p className="text-bark">{t('reset.invalidBody')}</p>
          <Link to="/forgot-password" className="press btn-primary inline-flex min-h-11 w-full items-center justify-center rounded-control bg-olive px-4 font-medium text-white hover:bg-olive-deep">
            {t('reset.newLink')}
          </Link>
        </div>
      </AuthShell>
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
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
      const { error } = await updatePassword(password);
      if (error) {
        if (error.code === 'same_password') setFormError(t('reset.same'));
        else if (error.code === 'weak_password') setFormError(t('signup.weak', { count: MIN_PASSWORD }));
        else setFormError(t('reset.error'));
        return;
      }
      toast.success(t('reset.done'));
      navigate('/', { replace: true });
    } catch {
      setFormError(t('reset.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <div className="stagger flex flex-col">
        <div className="mb-8 flex flex-col gap-3">
          <h1 className="text-[1.9375rem] leading-tight font-semibold">{t('reset.title')}</h1>
          <p className="text-bark">
            {t('reset.subtitle')} <span dir="ltr" className="font-semibold text-soil">{session.user?.email}</span>
          </p>
        </div>
        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field label={t('reset.password')} hint={t('signup.passwordHint', { count: MIN_PASSWORD })} error={errors.password}>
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
            {busy ? t('reset.submitting') : t('reset.submit')}
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}
