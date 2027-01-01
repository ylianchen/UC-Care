import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LANGUAGE_OPTIONS, type AppLocale } from './types.ts';
import { getBundle, getSavedLocale, I18nContext, LANG_STORAGE_KEY } from './useI18n.ts';

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>(() => getSavedLocale());

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const t = useMemo(() => getBundle(locale), [locale]);

  useEffect(() => {
    const opt = LANGUAGE_OPTIONS.find((item) => item.code === locale);
    document.documentElement.lang = opt?.htmlLang ?? 'en';
    document.title = t.docTitle;
  }, [locale, t.docTitle]);

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
