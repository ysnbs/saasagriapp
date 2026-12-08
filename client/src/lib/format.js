import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

export const LOCALES = { fr: 'fr-FR', ar: 'ar-MA' };

/** 'YYYY-MM-DD' for today in the user's local time zone. */
export function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseDate(value) {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function useFormat() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage === 'ar' ? 'ar' : 'fr';
  return useMemo(() => {
    const locale = LOCALES[lang];
    const numberFmt = new Intl.NumberFormat(locale);
    const priceFmt = new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    const dateFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    const longDateFmt = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return {
      locale,
      number: (n) => numberFmt.format(n ?? 0),
      price: (n) => (n === null || n === undefined || n === '' ? '—' : `${priceFmt.format(Number(n))} ${t('common.currency')}`),
      date: (v) => {
        const d = parseDate(v);
        return d ? dateFmt.format(d) : '—';
      },
      longDate: (v) => {
        const d = parseDate(v);
        return d ? longDateFmt.format(d) : '—';
      },
    };
  }, [lang, t]);
}
