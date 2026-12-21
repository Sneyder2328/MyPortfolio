import { useState, type CSSProperties } from "react";
import {
  BellRing,
  CalendarPlus,
  Check,
  CircleDollarSign,
  MessageCircle,
  MoveRight,
  Send,
  UserCheck,
} from "lucide-react";
import {
  CLOSES,
  OPENS,
  balanceOf,
  doctors,
  isClosed,
  nextOpenDay,
  serviceById,
  type Activity,
} from "./data";
import { useDemo } from "./DemoContext";
import { Delta, Stat, TrendChart } from "./charts";
import { Avatar, Button, Card, PageHeader, StatusChip, statusColor } from "./ui";

const ICONS: Record<Activity["kind"], typeof Check> = {
  confirm: Check,
  arrive: UserCheck,
  pay: CircleDollarSign,
  book: CalendarPlus,
  move: MoveRight,
  message: MessageCircle,
  done: Check,
};

export function Home() {
  const { t, format, clinic, now, go, language, setOverlay, setStatus } = useDemo();
  const today = clinic.appointments
    .filter((item) => item.day === 0 && item.status !== "cancelled")
    .sort((a, b) => a.start - b.start);
  const nameOf = (id: number) => clinic.patients[id - 1].name;

  const incomeOn = new Map<number, number>();
  for (const payment of clinic.payments) {
    incomeOn.set(payment.day, (incomeOn.get(payment.day) ?? 0) + payment.amount);
  }
  const openDays = Array.from({ length: 30 }, (_, i) => i - 30).filter((d) => !isClosed(d));
  const collected = incomeOn.get(0) ?? 0;
  const seen = today.filter((item) => item.status === "done").length;
  const owed = clinic.appointments.reduce((total, item) => total + balanceOf(item), 0);
  const debtors = new Set(
    clinic.appointments.filter((item) => balanceOf(item) > 0).map((item) => item.patientId)
  ).size;
  const occupancy = (day: number) => {
    const booked = clinic.appointments
      .filter((item) => item.day === day && !["cancelled", "noshow"].includes(item.status))
      .reduce((total, item) => total + item.minutes, 0);
    return (100 * booked) / (doctors.length * (CLOSES - OPENS));
  };
  const lastWeek = openDays.filter((d) => d >= -7);
  const usual = lastWeek.reduce((total, d) => total + occupancy(d), 0) / lastWeek.length;
  const waiting = today.filter((item) => item.status === "waiting" || item.status === "inroom");

  return (
    <>
      <PageHeader
        title={t("Buenos días, Elena", "Good morning, Elena")}
        note={t(
          `Hoy tienes ${today.length} citas y ${today.filter((i) => i.status === "waiting").length} pacientes en la sala.`,
          `You have ${today.length} appointments today and ${today.filter((i) => i.status === "waiting").length} patients waiting.`
        )}
      >
        <Button kind="main" onClick={() => setOverlay({ kind: "booking", draft: {} })}>
          <CalendarPlus size={16} />
          {t("Nueva cita", "New appointment")}
        </Button>
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat
          label={t("Cobrado hoy", "Collected today")}
          value={format.money(collected)}
          spark={openDays.slice(-10).map((d) => incomeOn.get(d) ?? 0)}
          onClick={() => go("billing")}
        >
          {t("a las", "by")} {format.time(now)}
        </Stat>
        <Stat label={t("Citas atendidas", "Patients seen")} value={`${seen}/${today.length}`} onClick={() => go("agenda")}>
          {today.filter((item) => item.status === "noshow").length} {t("no asistió", "no-show")}
        </Stat>
        <Stat label={t("Ocupación de hoy", "Booked today")} value={`${Math.round(occupancy(0))}%`} onClick={() => go("reports")}>
          <Delta value={occupancy(0) - usual} unit={t(" pts", " pts")} />
          {t("vs. la semana", "vs. last week")}
        </Stat>
        <Stat label={t("Por cobrar", "Outstanding")} value={format.money(owed)} onClick={() => go("billing")}>
          {debtors} {t("pacientes", "patients")}
        </Stat>
      </div>

      <Card
        className="mb-4 max-md:hidden"
        title={t("El día de un vistazo", "The day at a glance")}
        action={
          <Button kind="ghost" onClick={() => go("agenda")} className="-mr-2 -mt-1.5">
            {t("Abrir agenda", "Open schedule")}
          </Button>
        }
      >
        <DayLanes />
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="min-w-0 space-y-4">
          <Card
            title={t("Ingresos de los últimos 30 días", "Income over the last 30 days")}
            note={`${format.money(openDays.reduce((sum, d) => sum + (incomeOn.get(d) ?? 0), 0))} ${t("en", "in")} ${openDays.length} ${t("días de trabajo", "working days")}`}
          >
            <TrendChart
              title={t("Ingresos por día", "Income per day")}
              labels={openDays.map((d) => format.day(d, { day: "numeric", month: "short" }))}
              series={[
                {
                  name: t("Cobrado", "Collected"),
                  color: "var(--c1)",
                  values: openDays.map((d) => incomeOn.get(d) ?? 0),
                  area: true,
                },
              ]}
              format={format.money}
            />
          </Card>
          <Card title={t("Sala de espera", "Waiting room")}>
            {waiting.length === 0 ? (
              <p className="py-4 text-ui-soft">{t("No hay nadie esperando.", "Nobody is waiting.")}</p>
            ) : (
              <ul className="divide-y divide-ui-line">
                {waiting.map((item) => {
                  const wait = now - (item.arrived ?? now);
                  return (
                    <li key={item.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <Avatar name={nameOf(item.patientId)} doctorId={item.doctorId} />
                      <button
                        type="button"
                        className="min-w-0 flex-1 text-left"
                        onClick={() => setOverlay({ kind: "appointment", id: item.id })}
                      >
                        <span className="block truncate font-medium">{nameOf(item.patientId)}</span>
                        <span className="block truncate text-sm text-ui-soft">
                          {serviceById(item.serviceId).name[language]}
                          {item.status === "waiting" && `, ${t("espera", "waiting")} ${wait} min`}
                        </span>
                      </button>
                      {item.status === "waiting" ? (
                        <Button onClick={() => setStatus(item.id, "inroom")}>{t("Hacer pasar", "Call in")}</Button>
                      ) : (
                        <Button kind="main" onClick={() => go("consult", item.id)}>
                          {t("Abrir consulta", "Open visit")}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
        <div className="min-w-0 space-y-4">
          <Reminders />
          <Card title={t("Actividad", "Activity")}>
            <ol className="space-y-4">
              {clinic.activity.slice(0, 7).map((item) => {
                const Icon = ICONS[item.kind];
                return (
                  <li key={item.id} className="demo-rise flex gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ui-tint text-ui-accent-ink">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 text-sm">
                      {item.text}
                      <span className="block text-ui-soft">{format.time(item.minute)}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

/** One lane per doctor, with the current time across all of them. */
function DayLanes() {
  const { t, format, clinic, now, language, setOverlay } = useDemo();
  const span = CLOSES - OPENS;
  const at = (minutes: number) => `${(100 * (minutes - OPENS)) / span}%`;
  const hours = Array.from({ length: span / 60 }, (_, i) => OPENS + i * 60);

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div className="grid min-w-[760px] grid-cols-[9.5rem_1fr] gap-y-2">
        <span />
        <div className="relative h-5 text-xs text-ui-soft">
          {hours.map((hour) => (
            <span key={hour} className="absolute" style={{ left: at(hour) }}>
              {format.time(hour).replace(":00", "")}
            </span>
          ))}
        </div>
        {doctors.map((doctor, index) => (
          <div key={doctor.id} className="contents">
            <div className="flex items-center gap-2 pr-3 text-sm">
              <span className="h-8 w-1 rounded" style={{ background: doctor.color }} />
              <span className="min-w-0">
                <span className="block truncate font-medium">{doctor.name}</span>
                <span className="block truncate text-xs text-ui-soft">{doctor.specialty[language]}</span>
              </span>
            </div>
            <div className="relative h-12 rounded-lg bg-ui-sunken">
              {clinic.appointments
                .filter((item) => item.day === 0 && item.doctorId === doctor.id && item.status !== "cancelled")
                .map((item) => {
                  const patient = clinic.patients[item.patientId - 1];
                  const isOver = item.status === "done" || item.status === "noshow";
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setOverlay({ kind: "appointment", id: item.id })}
                      title={`${patient.name}, ${format.time(item.start)}`}
                      style={
                        {
                          "--doc": doctor.color,
                          left: `calc(${at(item.start)} + 1px)`,
                          width: `calc(${(100 * item.minutes) / span}% - 2px)`,
                          opacity: isOver ? 0.55 : 1,
                        } as CSSProperties
                      }
                      className="demo-appt absolute inset-y-1 overflow-hidden whitespace-nowrap rounded-md px-1 text-left text-[11px]"
                    >
                      <span className={`block font-medium ${item.status === "noshow" ? "line-through" : ""}`}>
                        {patient.name.split(" ")[0]}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1">
                        <span className="size-1.5 shrink-0 rounded-full" style={{ background: statusColor(item.status) }} />
                        <span className="text-ui-soft">{format.shortTime(item.start)}</span>
                      </span>
                    </button>
                  );
                })}
              <span
                className="pointer-events-none absolute -inset-y-1 z-10 w-0.5 bg-ui-danger"
                style={{ left: at(now) }}
                title={t("Ahora", "Now")}
              >
                {index === 0 && <span className="absolute -left-[3px] -top-1 size-2 rounded-full bg-ui-danger" />}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Sends every reminder for the next working day and shows the answers arrive. */
function Reminders() {
  const { t, clinic, sayDay, remind, format, go } = useDemo();
  const day = nextOpenDay(0);
  const [sent, setSent] = useState<number[]>([]);
  const pending = clinic.appointments
    .filter((item) => item.day === day && item.status === "pending")
    .sort((a, b) => a.start - b.start);
  const confirmed = sent.filter((id) =>
    clinic.appointments.some((item) => item.id === id && item.status === "confirmed")
  ).length;
  const tracked = sent.length ? sent : pending.slice(0, 5).map((item) => item.id);

  return (
    <Card
      title={t("Confirmar las próximas citas", "Confirm upcoming appointments")}
      note={
        sent.length
          ? t(`${confirmed} de ${sent.length} ya confirmaron`, `${confirmed} of ${sent.length} confirmed so far`)
          : t(
              `${pending.length} pacientes ${day === 1 ? "de mañana" : `d${sayDay(day)}`} no han confirmado`,
              `${pending.length} patients for ${sayDay(day).replace("on ", "")} have not confirmed`
            )
      }
    >
      {sent.length > 0 && (
        <div className="mb-4 h-2 overflow-hidden rounded-full bg-ui-sunken">
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{ width: `${(100 * confirmed) / sent.length}%`, background: "var(--st-done)" }}
          />
        </div>
      )}
      <ul className="mb-4 max-h-64 space-y-2.5 overflow-y-auto">
        {tracked.map((id) => {
          const item = clinic.appointments.find((appointment) => appointment.id === id)!;
          return (
            <li key={id} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                <span className="inline-block w-20 text-ui-soft">{format.time(item.start)}</span>
                {clinic.patients[item.patientId - 1].name}
              </span>
              <StatusChip status={item.status} />
            </li>
          );
        })}
      </ul>
      {sent.length ? (
        <Button className="w-full" onClick={() => go("messages")}>
          <MessageCircle size={16} />
          {t("Ver las respuestas", "See the replies")}
        </Button>
      ) : (
        <Button
          kind="main"
          className="w-full"
          disabled={pending.length === 0}
          onClick={() => {
            const ids = pending.map((item) => item.id);
            setSent(ids);
            remind(ids);
          }}
        >
          <Send size={15} />
          {t(`Enviar ${pending.length} recordatorios`, `Send ${pending.length} reminders`)}
        </Button>
      )}
      <p className="mt-3 flex items-start gap-2 text-xs text-ui-soft">
        <BellRing size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        {t("Es una simulación: no se envía ningún mensaje.", "This is a simulation: no message is sent.")}
      </p>
    </Card>
  );
}
