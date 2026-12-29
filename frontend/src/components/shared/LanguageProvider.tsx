'use client';

import React, { useEffect, useLayoutEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { loadLanguage } from '@/lib/i18n';
import { removeOldSecrets } from '@/lib/session';
import { getLang, isPublicPage, type Lang } from '@/lib/translate';

interface GoogleWindow {
  google?: { translate?: { TranslateElement: new (options: object, id: string) => unknown } };
  googleTranslateElementInit?: () => void;
}

/** Google Translate moves text around, which can make React's own updates fail. These guards let React carry on. */
const guardReact = () => {
  const { removeChild, insertBefore } = Node.prototype;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    return child.parentNode === this ? (removeChild.call(this, child) as T) : child;
  };
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, before: Node | null): T {
    return before && before.parentNode !== this ? node : (insertBefore.call(this, node, before) as T);
  };
};

const loadGoogleTranslate = () => {
  if (document.getElementById('google-translate-script')) return;
  guardReact();
  const page = window as unknown as GoogleWindow;
  page.googleTranslateElementInit = () => {
    if (!page.google?.translate) return;
    new page.google.translate.TranslateElement(
      { pageLanguage: 'en', includedLanguages: 'en,rw,fr', autoDisplay: false },
      'google_translate_element'
    );
  };
  const script = document.createElement('script');
  script.id = 'google-translate-script';
  script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  script.async = true;
  document.body.appendChild(script);
};

/**
 * Shows the site in the chosen language. Public pages use Google Translate.
 * Moving from a public page to any other page loads it afresh, so Google is
 * never present on a page that shows an account or a health record.
 */
export default function LanguageProvider({ children }: { children: React.ReactNode }) {
  const isPublic = isPublicPage(usePathname());
  // What this browser page was loaded with. It only changes with a full load
  const [loaded, setLoaded] = useState<{ lang: Lang; isPublic: boolean } | null>(null);
  const [ready, setReady] = useState(true);

  useLayoutEffect(() => {
    removeOldSecrets();
    const lang = getLang();
    const onPublicPage = isPublicPage(window.location.pathname);
    setLoaded({ lang, isPublic: onPublicPage });
    if (lang === 'en') return;
    if (onPublicPage) {
      loadGoogleTranslate();
      return;
    }
    setReady(false);
    loadLanguage(lang)
      .then(() => {
        document.documentElement.lang = lang;
      })
      // Without the words, the page is still usable in English
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const mustReload = loaded !== null && loaded.lang !== 'en' && loaded.isPublic !== isPublic;
  useEffect(() => {
    if (mustReload) window.location.reload();
  }, [mustReload]);

  return (
    <>
      <div id="google_translate_element" className="hidden" aria-hidden="true" />
      {ready && !mustReload && children}
    </>
  );
}
