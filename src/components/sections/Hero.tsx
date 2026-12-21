import { ArrowRight, CalendarDays, Check, MessageCircle } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { trackEvent } from "../../utils/analytics";
import { primaryContact } from "../../data/contact";
import { Button } from "../ui/Button";
import { SmoothLink } from "../ui/SmoothLink";
import { HeroProducts } from "./HeroProducts";

const PROOF = [
  "hero.proof_years",
  "hero.proof_experience",
  "hero.proof_free",
] as const;

export function Hero() {
  const { language, t } = useLanguage();
  const contact = primaryContact(language);
  const ContactIcon =
    contact.channel === "calendar" ? CalendarDays : MessageCircle;

  return (
    <section id="hero" className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-black via-black to-zinc-950" />

      <div className="relative z-10 max-w-[1200px] mx-auto px-6 pt-28 pb-8 lg:pt-32 lg:pb-8 grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] items-center gap-14 lg:gap-12">
        <div>
          {/* Byline */}
          <div className="flex items-center gap-3 mb-8 animate-fade-in">
            <img
              src="/images/photo_small.webp"
              alt=""
              width={48}
              height={48}
              className="w-12 h-12 rounded-full border border-white/15 shrink-0"
            />
            <div className="text-[13px] sm:text-sm leading-snug">
              <p className="text-white/80">
                <span className="block sm:inline font-semibold text-white">
                  {t("hero.name")}
                </span>
                <span className="hidden sm:inline"> · </span>
                {t("hero.role")}
              </p>
              <p className="text-white/50">{t("hero.location")}</p>
            </div>
          </div>

          {/* Value proposition */}
          <h1 className="text-4xl sm:text-5xl xl:text-[3.5rem] xl:leading-[1.08] font-bold tracking-tight text-balance mb-6 animate-fade-in-up">
            {t("hero.headline")}
          </h1>

          {/* Supporting line */}
          <p className="text-lg md:text-xl text-white/60 max-w-xl mb-9 animate-fade-in-up animation-delay-100">
            {t("hero.description")}
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-x-7 gap-y-5 mb-9 animate-fade-in-up animation-delay-200">
            <Button
              variant="primary"
              size="lg"
              href={contact.href}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap"
              onClick={() => trackEvent(`hero_${contact.channel}`)}
            >
              <ContactIcon size={20} aria-hidden="true" />
              {t("hero.contact")}
            </Button>
            <SmoothLink
              to="projects"
              className="group inline-flex items-center justify-center gap-2 py-2 font-medium text-white/80 hover:text-white transition-colors"
              onClick={() => trackEvent("hero_view_work")}
            >
              {t("hero.cta")}
              <ArrowRight
                size={18}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1"
              />
            </SmoothLink>
          </div>

          {/* Second audience */}
          <p className="mb-6 text-white/60 animate-fade-in animation-delay-300">
            {t("hero.startups")}{" "}
            <SmoothLink
              to="startups"
              className="font-medium text-brand hover:text-brand-hover underline underline-offset-4 transition-colors"
              onClick={() => trackEvent("hero_startups")}
            >
              {t("hero.startups_link")}
            </SmoothLink>
          </p>

          {/* Proof */}
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/60 animate-fade-in animation-delay-300">
            {PROOF.map((key) => (
              <li key={key} className="flex items-center gap-2">
                <Check size={15} className="text-brand" aria-hidden="true" />
                {t(key)}
              </li>
            ))}
          </ul>
        </div>

        <HeroProducts />
      </div>
    </section>
  );
}
