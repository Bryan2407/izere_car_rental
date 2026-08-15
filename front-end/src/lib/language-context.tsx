import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { translate, type Lang, type TranslationKey } from "./i18n";

type LanguageContextValue = {
  lang: Lang | null;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "izere.lang";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang | null>(null);

  // Read after hydration so SSR markup stays stable.
  useEffect(() => {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    if (stored === "rw" || stored === "en") setLangState(stored);
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang: (l) => {
        setLangState(l);
        try {
          window.sessionStorage.setItem(STORAGE_KEY, l);
        } catch {
          /* storage unavailable — language stays in memory */
        }
      },
      t: (key) => translate(lang ?? "en", key),
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside a LanguageProvider");
  return ctx;
}
