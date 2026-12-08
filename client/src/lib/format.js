import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

export const LOCALES = { fr: 'fr-FR', ar: 'ar-TN' };
// Numbers and prices use the same style in both languages ("9 405,5"): with ar-TN the
// thousands separator is a dot, so 9.405 DT could be read as 9 dinars 405 millimes.
const NUMBER_LOCALE = 'fr-FR';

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
    const numberFmt = new Intl.NumberFormat(NUMBER_LOCALE);
    const priceFmt = new Intl.NumberFormat(NUMBER_LOCALE, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    const dateFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    const longDateFmt = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return {
      locale,
      number: (n) => numberFmt.format(n ?? 0),
      // The number is wrapped in a left-to-right isolate (U+2066 … U+2069) so a minus sign
      // and the digits stay together in Arabic, with the currency after it in reading order.
      price: (n) => (n === null || n === undefined || n === '' ? '—' : `⁦${priceFmt.format(Number(n))}⁩ ${t('common.currency')}`),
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
