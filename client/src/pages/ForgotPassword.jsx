import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { Icon } from '../components/ui/Icon.jsx';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const { requestPasswordReset } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState(null);

  async function onSubmit(e) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get('email')).trim();
    setBusy(true);
    setError('');
    try {
      const { error: authError } = await requestPasswordReset(email);
      // Same answer whether or not the address has an account, so the form cannot be used
      // to find out who is registered. Only rate limiting is reported.
      if (authError && (authError.status === 429 || authError.code === 'over_email_send_rate_limit')) {
        setError(t('signup.rateLimit'));
        return;
      }
      setSentTo(email);
    } catch {
      setError(t('forgot.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      {sentTo ? (
        <div className="stagger flex flex-col items-start gap-4">
          <span className="icon-chip size-14 bg-olive-wash text-olive-deep">
            <Icon name="check" className="size-7" />
          </span>
          <h1 className="text-[1.9375rem] leading-tight font-semibold">{t('signup.checkTitle')}</h1>
          <p className="text-bark">
            {t('forgot.sentBody')} <span dir="ltr" className="font-semibold text-soil">{sentTo}</span>
          </p>
          <p className="text-sm text-lichen">{t('forgot.sentHint')}</p>
          <div className="flex w-full flex-col gap-2 pt-2">
            <Link to="/login" className="press btn-primary inline-flex min-h-11 items-center justify-center rounded-control bg-olive px-4 font-medium text-white hover:bg-olive-deep">
              {t('forgot.backToLogin')}
            </Link>
            <Button variant="ghost" onClick={() => setSentTo(null)}>
              {t('signup.otherEmail')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="stagger flex flex-col">
          <div className="mb-8 flex flex-col gap-3">
            <h1 className="text-[1.9375rem] leading-tight font-semibold">{t('forgot.title')}</h1>
            <p className="text-bark">{t('forgot.subtitle')}</p>
          </div>
          <form onSubmit={onSubmit} className="flex flex-col gap-5">
            <Field label={t('login.email')}>
              {(a11y) => <Input {...a11y} name="email" type="email" autoComplete="email" inputMode="email" dir="ltr" required />}
            </Field>
            {error ? (
              <p role="alert" className="rounded-control bg-rust-wash px-3 py-2 text-sm text-rust">
                {error}
              </p>
            ) : null}
            <Button type="submit" busy={busy} className="w-full">
              {busy ? t('forgot.submitting') : t('forgot.submit')}
            </Button>
          </form>
          <p className="mt-6 text-center">
            <Link to="/login" className="font-semibold text-olive underline-offset-4 hover:underline">
              {t('forgot.backToLogin')}
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}
