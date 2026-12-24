import { useLanguage } from "../../context/LanguageContext";

/** Real screens of two live products: Finve in a browser, Aprende con Cosmos on a phone. */
export function HeroProducts() {
  const { t } = useLanguage();

  return (
    <figure className="relative animate-fade-in-up animation-delay-200">
      <div
        aria-hidden="true"
        className="absolute -inset-16 bg-[radial-gradient(closest-side,rgba(0,194,199,0.22),transparent)]"
      />

      <div className="relative pr-6 pb-10 sm:pr-10">
        {/* Browser */}
        <div className="rounded-xl overflow-hidden border border-white/15 bg-zinc-900 shadow-2xl shadow-black">
          <div className="flex items-center gap-1.5 h-8 px-3 border-b border-white/10">
            <span className="w-2 h-2 rounded-full bg-white/20" />
            <span className="w-2 h-2 rounded-full bg-white/20" />
            <span className="w-2 h-2 rounded-full bg-white/20" />
            <span className="mx-auto pr-8 text-[11px] text-white/50">
              finve.net
            </span>
          </div>
          <img
            src="/images/hero_finve.webp"
            alt={t("hero.finve_alt")}
            width={1280}
            height={820}
            fetchPriority="high"
            className="block w-full h-auto"
          />
        </div>

        {/* Phone */}
        <div className="absolute right-0 bottom-0 w-[27%] rounded-[1.1rem] sm:rounded-[1.6rem] overflow-hidden border-[3px] sm:border-[5px] border-zinc-700 bg-black shadow-2xl shadow-black">
          <img
            src="/images/hero_aprende_con_cosmos.webp"
            alt={t("hero.cosmos_alt")}
            width={460}
            height={882}
            className="block w-full h-auto"
          />
        </div>
      </div>

      <figcaption className="relative mt-5 text-sm text-white/50">
        {t("hero.products")}
      </figcaption>
    </figure>
  );
}
