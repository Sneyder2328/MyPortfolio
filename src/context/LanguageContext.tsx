import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { en, type TranslationKey } from "../data/translations/en";
import { es } from "../data/translations/es";

type Language = "en" | "es";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const translations = { en, es };

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

const STORAGE_KEY = "portfolio-language";
/** Must match the language of the prerendered HTML, or hydration fails. */
const DEFAULT_LANGUAGE: Language = "es";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(DEFAULT_LANGUAGE);

  // The inline script in Layout.astro already resolved the visitor's language.
  useEffect(() => {
    setLanguageState(document.documentElement.lang === "en" ? "en" : "es");
  }, []);

  // Reveal the page once the text on screen is in the resolved language.
  useEffect(() => {
    if (document.documentElement.lang === language) {
      document.documentElement.classList.remove("lang-pending");
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  };

  const t = (key: TranslationKey): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

