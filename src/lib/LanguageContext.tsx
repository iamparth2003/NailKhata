import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import {
  translate,
  type AppLanguage,
  type TranslationKey,
} from './i18n';

const LANGUAGE_STORAGE_KEY = 'nailkhata_lang_v1';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => undefined,
  t: (key) => translate('en', key),
});

function readStoredLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (raw === 'en' || raw === 'hi' || raw === 'gu') return raw;
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(readStoredLanguage);

  function setLang(next: AppLanguage) {
    setLangState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    }
  }

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t: (key) => translate(lang, key),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n() {
  return useContext(LanguageContext);
}
