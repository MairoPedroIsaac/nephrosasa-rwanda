/**
 * The chosen language, kept in the `googtrans` cookie.
 *
 * Pages without personal data are translated by the Google Translate widget,
 * which reads that cookie. All other pages use our own words (see i18n.ts) and
 * never load Google. Changing the language reloads the page.
 */
export type Lang = 'en' | 'rw' | 'fr';
export const LANGS: Lang[] = ['en', 'rw', 'fr'];

/** Home, About, Contact and Privacy Policy. next.config.ts allows Google on the same pages only. */
export const isPublicPage = (path: string) => /^(\/(en|rw|fr))?(\/(about|contact|privacy-policy))?\/?$/.test(path);

const COOKIE = 'googtrans';

const domains = () => {
  const host = window.location.hostname;
  const list = ['', host];
  if (host.split('.').length > 1 && host !== 'localhost') list.push('.' + host);
  return list;
};

export const getLang = (): Lang => {
  if (typeof document === 'undefined') return 'en';
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  const value = match ? decodeURIComponent(match[1]) : '';
  const lang = value.split('/').pop() as Lang;
  return LANGS.includes(lang) ? lang : 'en';
};

export const setLang = (lang: Lang) => {
  if (typeof document === 'undefined') return;
  const expired = 'expires=Thu, 01 Jan 1970 00:00:00 GMT';
  // Clear every variant first so an old value cannot win
  for (const d of domains()) {
    document.cookie = `${COOKIE}=; ${expired}; path=/${d ? `; domain=${d}` : ''}`;
  }
  if (lang !== 'en') {
    for (const d of domains()) {
      document.cookie = `${COOKIE}=/en/${lang}; path=/; max-age=31536000${d ? `; domain=${d}` : ''}`;
    }
  }
  try {
    localStorage.setItem('lang', lang);
  } catch {}
  window.location.reload();
};
