/**
 * Translations for every page that shows an account or health information.
 *
 * The words live in src/lib/translations, so nothing on these pages is sent to
 * a translation company. Write the English text in the page, as in
 * t('Log Vitals'), and add it to both translation files.
 */
import type { Lang } from './translate';

type Words = Record<string, string>;

let words: Words = {};
let locales: string[] = ['en-RW'];

/** Get the words for a language ready. English needs none. */
export const loadLanguage = async (lang: Lang) => {
  if (lang === 'fr') words = (await import('./translations/fr')).default;
  if (lang === 'rw') words = (await import('./translations/rw')).default;
  // Browsers without Kinyarwanda dates fall back to English ones
  locales = lang === 'en' ? ['en-RW'] : [`${lang}-RW`, 'en-RW'];
};

/** The text in the chosen language, or the English text when it has no translation. */
export const t = (text: string): string => words[text] ?? text;

/** A message from the server. Its numbers are kept, so one translation covers them all. */
export const tServer = (text: string): string => {
  if (words[text]) return words[text];
  const numbers = text.match(/\d+(\.\d+)?/g) ?? [];
  const translated = words[text.replace(/\d+(\.\d+)?/g, '#')];
  return translated ? translated.replace(/#/g, () => numbers.shift() ?? '') : text;
};

/** For toLocaleDateString and similar. */
export const dateLocale = () => locales;
