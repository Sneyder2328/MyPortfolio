import { useEffect, useState } from "react";
import { clsx } from "clsx";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDollarSign,
  Home as HomeIcon,
  MessageCircle,
  Moon,
  RotateCcw,
  Search,
  Stethoscope,
  Sun,
  Users,
} from "lucide-react";
import type { Language } from "../../context/LanguageContext";
import { primaryContact } from "../../data/contact";
import { trackEvent } from "../../utils/analytics";
import { Agenda } from "./Agenda";
import { Consult } from "./Consult";
import { DemoContext, useClinicStore, useDemo, type TourStep, type View } from "./DemoContext";
import { Home } from "./Home";
import { Messages } from "./Messages";
import { Overlays } from "./Overlays";
import { Patients } from "./Patients";
import { Payments } from "./Payments";
import { Reports } from "./Reports";
import { Avatar, Button } from "./ui";

const NAV: { view: View; icon: typeof HomeIcon; label: [es: string, en: string] }[] = [
  { view: "home", icon: HomeIcon, label: ["Inicio", "Home"] },
  { view: "agenda", icon: CalendarDays, label: ["Agenda", "Schedule"] },
  { view: "patients", icon: Users, label: ["Pacientes", "Patients"] },
  { view: "messages", icon: MessageCircle, label: ["Mensajes", "Messages"] },
  { view: "billing", icon: CircleDollarSign, label: ["Cobros", "Billing"] },
  { view: "reports", icon: BarChart3, label: ["Reportes", "Reports"] },
];

const SCREENS: Record<View, () => React.ReactNode> = {
  home: Home,
  agenda: Agenda,
  patients: Patients,
  messages: Messages,
  billing: Payments,
  reports: Reports,
  consult: Consult,
};

export function ClinicDemo({ language }: { language: Language }) {
  const store = useClinicStore(language);
  const { t, route, overlay, setOverlay, toast, setToast, clinic, format, now, go, reset } = store;
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const Screen = SCREENS[route.view];
  const contact = primaryContact(language, t("vi la demo de agenda y cobros", "I saw the scheduling demo"));
  const other = language === "es" ? "en" : "es";

  useEffect(() => {
    trackEvent("demo_view", { view: route.view });
  }, [route.view]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOverlay({ kind: "palette" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setOverlay]);

  const isCurrent = (view: View) =>
    view === route.view || (view === "agenda" && route.view === "consult");
  const search = () => setOverlay({ kind: "palette" });

  return (
    <DemoContext.Provider value={store}>
      <div className="clinic-demo min-h-dvh" data-theme={theme}>
        <div className="bg-zinc-950 text-sm text-white">
          <div className="mx-auto flex h-12 max-w-[1500px] items-center gap-3 px-3 sm:gap-5 sm:px-5">
            <a
              href={`/${language}/#projects`}
              aria-label={t("Volver al portafolio", "Back to portfolio")}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 text-white/75 hover:text-white"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span className="hidden sm:inline">{t("Volver al portafolio", "Back to portfolio")}</span>
            </a>
            <p className="min-w-0 flex-1 truncate text-center text-white/75">
              <span className="sm:hidden">{t("Demo, datos inventados", "Demo, made-up data")}</span>
              <span className="hidden sm:inline">
                {t("Demo con datos inventados. Nada se guarda ni se envía.", "Demo with made-up data. Nothing is saved or sent.")}
              </span>
            </p>
            <a href={`/${other}/demo/`} hrefLang={other} className="hidden px-1 text-white/75 hover:text-white sm:block">
              {other.toUpperCase()}
            </a>
            <a
              href={contact.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("demo_contact", { channel: contact.channel })}
              className="shrink-0 rounded-lg bg-brand px-3 py-1.5 font-medium text-black hover:bg-brand-hover"
            >
              {t("Quiero algo así", "I want this")}
            </a>
          </div>
        </div>

        <div className="mx-auto flex max-w-[1500px]">
          <aside className="sticky top-0 hidden h-[calc(100dvh-3rem)] w-60 shrink-0 flex-col border-r border-ui-line px-3 py-5 lg:flex">
            <p className="mb-6 flex items-center gap-2.5 whitespace-nowrap px-2 font-semibold">
              <span className="flex size-9 items-center justify-center rounded-xl bg-ui-accent text-white">
                <Stethoscope size={19} aria-hidden="true" />
              </span>
              {t("Consultorio Demo", "Demo Clinic")}
            </p>
            <nav aria-label={t("Secciones", "Sections")} className="space-y-1">
              {NAV.map(({ view, icon: Icon, label }) => (
                <a
                  key={view}
                  href={`#/${view}`}
                  aria-current={isCurrent(view) ? "page" : undefined}
                  className={clsx(
                    "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                    isCurrent(view) ? "bg-ui-tint text-ui-accent-ink" : "text-ui-soft hover:bg-ui-sunken hover:text-ui-ink"
                  )}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span className="flex-1">{t(...label)}</span>
                  {view === "messages" && clinic.unread.length > 0 && (
                    <span className="rounded-full bg-ui-accent px-1.5 text-xs leading-5 text-white">{clinic.unread.length}</span>
                  )}
                </a>
              ))}
            </nav>
            <div className="mt-auto space-y-3">
              <Tour />
              <div className="flex items-center gap-3 border-t border-ui-line px-2 pt-4">
                <Avatar name="Elena Márquez" />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block truncate font-medium">Dra. Elena</span>
                  <span className="block text-ui-soft">{t("Administradora", "Admin")}</span>
                </span>
                <Button kind="ghost" className="px-2" onClick={reset} label={t("Reiniciar la demo", "Restart the demo")}>
                  <RotateCcw size={16} />
                </Button>
              </div>
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <div className="sticky top-0 z-30 border-b border-ui-line bg-ui-bg/90 backdrop-blur">
              <div className="flex h-14 items-center gap-2 px-4 sm:px-6">
                <span className="flex size-8 items-center justify-center rounded-lg bg-ui-accent text-white lg:hidden">
                  <Stethoscope size={17} aria-hidden="true" />
                </span>
                <button
                  type="button"
                  onClick={search}
                  className="flex min-h-9 min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-ui-line bg-ui-card px-3 text-left text-sm text-ui-soft sm:max-w-sm"
                >
                  <Search size={16} className="shrink-0" aria-hidden="true" />
                  <span className="flex-1 truncate">{t("Buscar paciente o acción", "Search patients or actions")}</span>
                  <kbd className="hidden rounded border border-ui-line px-1.5 font-sans text-xs sm:block">⌘ K</kbd>
                </button>
                <span className="ml-auto hidden text-sm tabular-nums text-ui-soft sm:block" title={t("Hora de la demo", "Demo time")}>
                  {format.time(now)}
                </span>
                <Button
                  kind="ghost"
                  className="px-2"
                  onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                  label={theme === "light" ? t("Modo oscuro", "Dark mode") : t("Modo claro", "Light mode")}
                >
                  {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
                </Button>
              </div>
            </div>
            <main
              key={`${route.view}-${route.id ?? ""}`}
              className="demo-rise px-4 pb-28 pt-5 sm:px-6 lg:pb-12"
            >
              <Screen />
              <div className="mt-6 lg:hidden">
                {route.view === "home" && <Tour />}
              </div>
            </main>
          </div>
        </div>

        <nav
          aria-label={t("Secciones", "Sections")}
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-ui-line bg-ui-card pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          {NAV.map(({ view, icon: Icon, label }) => (
            <a
              key={view}
              href={`#/${view}`}
              aria-current={isCurrent(view) ? "page" : undefined}
              onClick={() => view === route.view && route.id && go(view)}
              className={clsx(
                "relative flex flex-col items-center gap-1 py-2 text-[11px] font-medium",
                isCurrent(view) ? "text-ui-accent-ink" : "text-ui-soft"
              )}
            >
              <Icon size={20} aria-hidden="true" />
              {t(...label)}
              {view === "messages" && clinic.unread.length > 0 && (
                <span className="absolute right-[calc(50%-16px)] top-1.5 size-2.5 rounded-full border-2 border-ui-card bg-ui-danger" />
              )}
            </a>
          ))}
        </nav>

        {overlay && <Overlays />}

        <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6">
          {toast && (
            <p
              key={toast.id}
              className="demo-rise pointer-events-auto flex items-center gap-4 rounded-xl bg-ui-ink px-4 py-2.5 text-sm font-medium text-ui-bg shadow-xl"
            >
              {toast.text}
              {toast.undo && (
                <button
                  type="button"
                  onClick={() => {
                    toast.undo?.();
                    setToast(null);
                  }}
                  className="font-semibold underline underline-offset-4"
                >
                  {t("Deshacer", "Undo")}
                </button>
              )}
            </p>
          )}
        </div>
      </div>
    </DemoContext.Provider>
  );
}

/** A short list of things worth trying, ticked off as the visitor does them. */
function Tour() {
  const { t, tour, go, clinic } = useDemo();
  const [isOpen, setIsOpen] = useState(true);
  const visit = clinic.appointments.find((item) => item.day === 0 && item.status === "inroom");
  const steps: { id: TourStep; label: string; run: () => void }[] = [
    { id: "remind", label: t("Envía recordatorios", "Send reminders"), run: () => go("home") },
    { id: "move", label: t("Mueve una cita", "Move an appointment"), run: () => go("agenda") },
    { id: "consult", label: t("Atiende a un paciente", "See a patient"), run: () => (visit ? go("consult", visit.id) : go("agenda")) },
    { id: "pay", label: t("Registra un pago", "Record a payment"), run: () => go("billing") },
    { id: "report", label: t("Filtra un reporte", "Filter a report"), run: () => go("reports") },
  ];
  const isComplete = tour.length === steps.length;

  return (
    <section className="demo-card p-3 text-sm">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-2 px-1 font-semibold"
      >
        {isComplete ? t("¡Lo probaste todo!", "You tried it all!") : t("Pruébalo tú", "Try it yourself")}
        <span className="flex items-center gap-1.5 font-normal text-ui-soft">
          {tour.length}/{steps.length}
          <ChevronDown size={15} className={clsx("transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
        </span>
      </button>
      <div className="mx-1 mt-2.5 h-1.5 overflow-hidden rounded-full bg-ui-sunken">
        <div
          className="h-full rounded-full bg-ui-accent transition-[width] duration-500"
          style={{ width: `${(100 * tour.length) / steps.length}%` }}
        />
      </div>
      {isOpen && (
        <ol className="mt-2">
          {steps.map((step) => {
            const isDone = tour.includes(step.id);
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={step.run}
                  className={clsx(
                    "flex min-h-9 w-full items-center gap-2.5 rounded-lg px-1 text-left hover:bg-ui-sunken",
                    isDone && "text-ui-soft line-through"
                  )}
                >
                  <span
                    className={clsx(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border",
                      isDone ? "border-ui-accent bg-ui-accent text-white" : "border-ui-line"
                    )}
                  >
                    {isDone && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                  </span>
                  {step.label}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
