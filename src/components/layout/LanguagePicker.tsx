import { Fragment } from "react";
import { clsx } from "clsx";
import { useLanguage, type Language } from "../../context/LanguageContext";

const LANGUAGES = [
  { code: "en", label: "Switch to English" },
  { code: "es", label: "Cambiar a Español" },
] as const;

/** Read by the redirects in vercel.json, so "/" honours the visitor's choice. */
function rememberLanguage(language: Language) {
  document.cookie = `lang=${language}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguagePicker() {
  const { language } = useLanguage();

  return (
    <div className="flex items-center gap-1 text-sm font-medium">
      {LANGUAGES.map(({ code, label }, index) => (
        <Fragment key={code}>
          {index > 0 && <span className="text-white/30">/</span>}
          <a
            href={`/${code}/`}
            hrefLang={code}
            lang={code}
            onClick={() => rememberLanguage(code)}
            className={clsx(
              "px-2 py-1 rounded-md transition-all duration-200",
              language === code
                ? "text-white bg-white/10"
                : "text-white/50 hover:text-white/80"
            )}
            aria-label={label}
            aria-current={language === code ? "page" : undefined}
          >
            {code.toUpperCase()}
          </a>
        </Fragment>
      ))}
    </div>
  );
}
