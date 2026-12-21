import { ArrowUpRight, CalendarDays, Check, MessageCircle } from "lucide-react";
import { startupContact } from "../../data/contact";
import { followUps, included, stages } from "../../data/startups";
import { useLanguage } from "../../context/LanguageContext";
import { trackEvent } from "../../utils/analytics";
import { AnimatedContainer } from "../ui/AnimatedContainer";
import { Button } from "../ui/Button";

export function Startups() {
  const { language, t } = useLanguage();
  const contact = startupContact(language);
  const ContactIcon =
    contact.channel === "calendar" ? CalendarDays : MessageCircle;

  return (
    <section id="startups" className="relative py-24 md:py-32 bg-zinc-950">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-x-16 gap-y-10 items-end mb-14">
          <AnimatedContainer>
            <p className="mb-4 font-medium text-brand">{t("startups.label")}</p>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-balance mb-5">
              {t("startups.title")}
            </h2>
            <p className="text-lg text-white/60 leading-relaxed">
              {t("startups.subtitle")}
            </p>
          </AnimatedContainer>
          <AnimatedContainer delay={100}>
            <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
              {included.map((item) => (
                <li key={item.en} className="flex items-start gap-2.5 text-white/80">
                  <Check size={17} className="mt-1 shrink-0 text-brand" aria-hidden="true" />
                  {item[language]}
                </li>
              ))}
            </ul>
          </AnimatedContainer>
        </div>

        <AnimatedContainer className="border border-white/10 rounded-2xl overflow-hidden bg-black">
          <ol className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
            {stages.map((stage, index) => (
              <li key={stage.name.en} className="p-6 lg:p-8">
                <p className="mb-3 text-sm font-mono text-brand">{index + 1}</p>
                <h3 className="text-xl font-semibold mb-2">{stage.name[language]}</h3>
                <p className="text-white/60 leading-relaxed">{stage.description[language]}</p>
              </li>
            ))}
          </ol>
          <div className="border-t border-white/10 bg-zinc-900/60 p-6 lg:p-8">
            <h3 className="text-xl font-semibold mb-5">{t("startups.after_title")}</h3>
            <ul className="grid md:grid-cols-2 gap-x-12 gap-y-6">
              {followUps.map((option) => (
                <li key={option.name.en} className="border-l-2 border-brand pl-4">
                  <h4 className="font-semibold mb-1">{option.name[language]}</h4>
                  <p className="text-white/60 leading-relaxed">{option.description[language]}</p>
                </li>
              ))}
            </ul>
          </div>
        </AnimatedContainer>

        <AnimatedContainer className="mt-10 flex flex-col sm:flex-row sm:items-center gap-x-7 gap-y-5">
          <Button
            href={contact.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("startups_cta", { channel: contact.channel })}
          >
            <ContactIcon size={18} aria-hidden="true" />
            {t("startups.cta")}
          </Button>
          <a
            href="https://www.finve.net/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 py-2 font-medium text-white/80 hover:text-white transition-colors"
            onClick={() => trackEvent("startups_finve")}
          >
            {t("startups.example")}
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </AnimatedContainer>
      </div>
    </section>
  );
}
