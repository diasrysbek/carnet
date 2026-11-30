import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ru from './locales/ru.json';
import kk from './locales/kk.json';
import en from './locales/en.json';

export const SUPPORTED = ['ru', 'kk', 'en'];
export const detect = () => {
  const l = (navigator.language || 'ru').slice(0, 2);
  return SUPPORTED.includes(l) ? l : 'ru';
};

i18n.use(initReactI18next).init({
  resources: { ru: { translation: ru }, kk: { translation: kk }, en: { translation: en } },
  lng: detect(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  saveMissing: import.meta.env.DEV,
  missingKeyHandler: (_l, _ns, key) => console.warn('[i18n] нет ключа:', key),
});
i18n.on('languageChanged', (l) => { document.documentElement.lang = l; });
export default i18n;
