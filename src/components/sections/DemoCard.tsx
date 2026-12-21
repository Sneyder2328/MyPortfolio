import { ArrowRight } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { trackEvent } from "../../utils/analytics";
import { AnimatedContainer } from "../ui/AnimatedContainer";

export function DemoCard() {
  const { language, t } = useLanguage();

  return (
    <AnimatedContainer className="mb-6 lg:mb-8">
      <a
        href={`/${language}/demo/`}
        onClick={() => trackEvent("demo_open")}
        className="group grid md:grid-cols-2 items-center overflow-hidden bg-zinc-950 border border-brand/30 hover:border-brand/60 rounded-2xl transition-colors"
      >
        <div className="p-6 sm:p-8 lg:p-10">
          <p className="mb-3 text-sm font-medium text-brand">{t("demo.badge")}</p>
          <h3 className="mb-3 text-2xl lg:text-3xl font-semibold text-balance">
            {t("demo.title")}
          </h3>
          <p className="mb-6 text-white/60 leading-relaxed">
            {t("demo.description")}
          </p>
          <span className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-black bg-brand group-hover:bg-brand-hover rounded-lg transition-colors">
            {t("demo.cta")}
            <ArrowRight size={16} aria-hidden="true" />
          </span>
        </div>
        <img
          src={`/images/demo_${language}.webp`}
          alt={t("demo.image_alt")}
          width={1200}
          height={800}
          loading="lazy"
          className="w-full h-full object-cover object-left-top"
        />
      </a>
    </AnimatedContainer>
  );
}
