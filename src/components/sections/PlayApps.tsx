import { ArrowUpRight } from "lucide-react";
import { PLAY_DEVELOPER_URL, playApps, playUrl } from "../../data/apps";
import { useLanguage } from "../../context/LanguageContext";
import { trackEvent } from "../../utils/analytics";
import { AnimatedContainer } from "../ui/AnimatedContainer";

export function PlayApps() {
  const { language, t } = useLanguage();

  return (
    <AnimatedContainer className="mt-8 p-6 sm:p-8 bg-zinc-950 border border-white/5 rounded-2xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h3 className="text-xl font-semibold mb-1 text-balance">{t("apps.title")}</h3>
          <p className="text-sm text-white/60 text-balance">{t("apps.subtitle")}</p>
        </div>
        <a
          href={PLAY_DEVELOPER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 shrink-0 text-sm font-medium text-brand hover:text-brand-hover transition-colors"
          onClick={() => trackEvent("apps_view_all")}
        >
          {t("apps.view_all")}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>

      <ul className="grid grid-cols-4 lg:grid-cols-8 gap-x-3 gap-y-6">
        {playApps.map((app) => (
          <li key={app.id}>
            <a
              href={playUrl(app, language)}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col items-center gap-2.5 text-center"
              onClick={() => trackEvent("project_get_app", { projectId: app.id })}
            >
              <img
                src={`/images/apps/${app.id}.webp`}
                alt=""
                width={192}
                height={192}
                loading="lazy"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-[22%] border border-white/10 transition-transform duration-200 group-hover:scale-105"
              />
              <span className="text-xs leading-tight text-white/60 group-hover:text-white transition-colors">
                {app.name[language]}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </AnimatedContainer>
  );
}
