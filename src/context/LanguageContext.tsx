import { createContext, useContext, type ReactNode } from "react";
import { en, type TranslationKey } from "../data/translations/en";
import { es } from "../data/translations/es";

export type Language = "en" | "es";

interface LanguageContextType {
  language: Language;
  t: (key: TranslationKey) => string;
}

const translations = { en, es };

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

interface LanguageProviderProps {
  /** Fixed by the URL: each language is its own page, /es/ and /en/. */
  language: Language;
  children: ReactNode;
}

export function LanguageProvider({ language, children }: LanguageProviderProps) {
  const t = (key: TranslationKey): string => translations[language][key] || key;

  return (
    <LanguageContext.Provider value={{ language, t }}>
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
