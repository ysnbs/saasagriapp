import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from './fr.json';
import ar from './ar.json';

export const LANGS = ['fr', 'ar'];
const STORAGE_KEY = 'troupeau.lang';

function storedLang() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return LANGS.includes(v) ? v : 'fr';
  } catch {
    return 'fr';
  }
}

function applyToDocument(lng) {
  const lang = LANGS.includes(lng) ? lng : 'fr';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = i18n.t('app.name');
}

i18n.on('languageChanged', (lng) => {
  applyToDocument(lng);
  try {
    localStorage.setItem(STORAGE_KEY, lng);
  } catch {
    /* private mode: ignore */
  }
});

i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, ar: { translation: ar } },
  lng: storedLang(),
  fallbackLng: 'fr',
  supportedLngs: LANGS,
  interpolation: { escapeValue: false },
  returnNull: false,
});

applyToDocument(i18n.language);

export default i18n;
