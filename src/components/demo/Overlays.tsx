import { useEffect, useMemo, useRef, useState, type SubmitEvent } from "react";
import { clsx } from "clsx";
import {
  BarChart3,
  CalendarDays,
  CalendarPlus,
  Check,
  CircleDollarSign,
  Home,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Stethoscope,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import {
  FUTURE_DAYS,
  allergies,
  balanceOf,
  conditions,
  doctorById,
  doctors,
  firstName,
  freeSlots,
  isClosed,
  serviceById,
  services,
  type Appointment,
  type Method,
  type Status,
} from "./data";
import { useDemo, type BookingDraft } from "./DemoContext";
import { Avatar, Button, Dialog, Field, METHODS, StatusChip, fieldClass, useLabels } from "./ui";

/** Accent-insensitive, so "maria" finds "María". */
export const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export function Overlays() {
  const { overlay, setOverlay } = useDemo();
  const close = () => setOverlay(null);
  switch (overlay?.kind) {
    case "appointment":
      return <AppointmentPanel key={overlay.id} id={overlay.id} onClose={close} />;
    case "booking":
      return <BookingPanel draft={overlay.draft} onClose={close} />;
    case "payment":
      return <PaymentDialog key={overlay.id} id={overlay.id} onClose={close} />;
    case "palette":
      return <Palette onClose={close} />;
    default:
      return null;
  }
}

const FLOW: Status[] = ["pending", "confirmed", "waiting", "inroom", "done"];

function AppointmentPanel({ id, onClose }: { id: number; onClose: () => void }) {
  const { t, format, language, clinic, now, summaries, setStatus, remind, go, setOverlay } = useDemo();
  const labels = useLabels();
  const [isMoving, setIsMoving] = useState(false);
  const item = clinic.appointments.find((appointment) => appointment.id === id)!;
  const patient = clinic.patients[item.patientId - 1];
  const doctor = doctorById(item.doctorId);
  const summary = summaries.get(patient.id)!;
  const balance = balanceOf(item);
  const isExpected = item.status === "pending" || item.status === "confirmed";
  const stage = FLOW.indexOf(item.status);

  return (
    <Dialog title={t("Cita", "Appointment")} onClose={onClose} side>
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={patient.name} doctorId={doctor.id} size={52} />
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => go("patients", patient.id)}
            className="block truncate text-left text-lg font-semibold hover:underline"
          >
            {patient.name}
          </button>
          <p className="text-sm text-ui-soft">
            {patient.age} {t("años", "years old")}, {patient.phone}
          </p>
        </div>
      </div>

      {stage >= 0 ? (
        <ol className="mb-6 flex gap-1.5" aria-label={labels.status(item.status)}>
          {FLOW.map((status, index) => (
            <li key={status} className="flex-1">
              <span
                className="block h-1.5 rounded-full transition-colors duration-500"
                style={{ background: index <= stage ? "var(--c1)" : "var(--ui-sunken)" }}
              />
              <span
                className={clsx(
                  "mt-1.5 block text-[11px] leading-tight",
                  index === stage ? "font-semibold" : "text-ui-soft"
                )}
              >
                {labels.status(status)}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mb-6">
          <StatusChip status={item.status} />
        </p>
      )}

      <dl className="mb-6 space-y-3 rounded-xl bg-ui-sunken p-4 text-sm">
        {[
          [t("Cuándo", "When"), `${format.day(item.day, { weekday: "long", day: "numeric", month: "long" })}, ${format.time(item.start)}`],
          [t("Servicio", "Service"), `${serviceById(item.serviceId).name[language]} (${item.minutes} min)`],
          [t("Profesional", "Doctor"), doctor.name],
          [t("Precio", "Price"), format.money(item.price)],
          [t("Origen", "Booked"), item.online ? t("Reserva en línea", "Online") : t("Recepción", "Front desk")],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-ui-soft">{label}</dt>
            <dd className="text-right font-medium first-letter:uppercase">{value}</dd>
          </div>
        ))}
      </dl>

      {(patient.allergy || patient.condition) && (
        <p className="mb-6 text-sm">
          {patient.allergy && (
            <span className="block font-medium text-ui-danger">
              {t("Alergia:", "Allergy:")} {allergies[patient.allergy][language]}
            </span>
          )}
          {patient.condition && (
            <span className="block text-ui-soft">
              {t("Antecedente:", "Condition:")} {conditions[patient.condition][language]}
            </span>
          )}
        </p>
      )}

      {isMoving ? (
        <MoveForm item={item} onDone={() => setIsMoving(false)} />
      ) : (
        <div className="space-y-2">
          {isExpected && item.day === 0 && (
            <Button kind="main" className="w-full" onClick={() => setStatus(id, "waiting")}>
              {t("Marcar que llegó", "Mark as arrived")}
            </Button>
          )}
          {item.status === "waiting" && (
            <Button kind="main" className="w-full" onClick={() => setStatus(id, "inroom")}>
              {t("Hacer pasar", "Call in")}
              {item.arrived && ` (${now - item.arrived} min)`}
            </Button>
          )}
          {item.status === "inroom" && (
            <Button kind="main" className="w-full" onClick={() => go("consult", id)}>
              <Stethoscope size={16} />
              {t("Abrir consulta", "Open visit")}
            </Button>
          )}
          {balance > 0 && (
            <Button kind="main" className="w-full" onClick={() => setOverlay({ kind: "payment", id })}>
              {t("Cobrar", "Collect")} {format.money(balance)}
            </Button>
          )}
          {item.status === "pending" && item.day >= 0 && (
            <Button className="w-full" onClick={() => { remind([id]); go("messages", patient.id); }}>
              <MessageCircle size={16} />
              {t("Pedir confirmación por WhatsApp", "Ask to confirm by message")}
            </Button>
          )}
          {isExpected && item.day >= 0 && (
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setIsMoving(true)}>{t("Reprogramar", "Reschedule")}</Button>
              {item.day === 0 ? (
                <Button onClick={() => { setStatus(id, "noshow"); onClose(); }}>{t("No asistió", "No-show")}</Button>
              ) : (
                <Button onClick={() => { setStatus(id, "cancelled"); onClose(); }}>{t("Cancelar cita", "Cancel it")}</Button>
              )}
            </div>
          )}
          <Button kind="ghost" className="w-full" onClick={() => go("patients", patient.id)}>
            {t(`Ver ficha (${summary.seen} visitas)`, `Open record (${summary.seen} visits)`)}
          </Button>
        </div>
      )}
    </Dialog>
  );
}

function DaySelect({ value, onChange }: { value: number; onChange: (day: number) => void }) {
  const { format, t } = useDemo();
  const days = Array.from({ length: FUTURE_DAYS + 1 }, (_, i) => i).filter((day) => !isClosed(day));
  return (
    <select className={fieldClass} value={value} onChange={(event) => onChange(Number(event.target.value))}>
      {days.map((day) => (
        <option key={day} value={day}>
          {day === 0 ? `${t("Hoy", "Today")}, ` : ""}
          {format.day(day, { weekday: "long", day: "numeric", month: "long" })}
        </option>
      ))}
    </select>
  );
}

function SlotPicker({
  slots,
  value,
  onChange,
}: {
  slots: number[];
  value?: number;
  onChange: (slot: number) => void;
}) {
  const { t, format } = useDemo();
  if (slots.length === 0) {
    return (
      <p className="rounded-lg bg-ui-sunken p-3 text-sm">
        {t("No quedan horas libres este día. Prueba con otro.", "No free times left on this day. Try another one.")}
      </p>
    );
  }
  return (
    <div role="group" aria-label={t("Hora", "Time")} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {slots.map((slot) => (
        <button
          key={slot}
          type="button"
          aria-pressed={slot === value}
          onClick={() => onChange(slot)}
          className={clsx(
            "min-h-9 rounded-lg border text-sm tabular-nums",
            slot === value
              ? "border-ui-accent bg-ui-accent font-medium text-white"
              : "border-ui-line hover:bg-ui-tint"
          )}
        >
          {format.time(slot)}
        </button>
      ))}
    </div>
  );
}

function MoveForm({ item, onDone }: { item: Appointment; onDone: () => void }) {
  const { t, clinic, now, move } = useDemo();
  const [day, setDay] = useState(item.day);
  const [start, setStart] = useState<number>();
  const slots = freeSlots(clinic, item.doctorId, day, item.minutes, now, item.id);
  const chosen = start !== undefined && slots.includes(start) ? start : undefined;

  return (
    <div className="space-y-4">
      <Field label={t("Nuevo día", "New day")}>
        <DaySelect value={day} onChange={setDay} />
      </Field>
      <SlotPicker slots={slots} value={chosen} onChange={setStart} />
      <div className="flex justify-end gap-2">
        <Button onClick={onDone}>{t("Volver", "Back")}</Button>
        <Button
          kind="main"
          disabled={chosen === undefined}
          onClick={() => {
            move(item.id, day, chosen!);
            onDone();
          }}
        >
          {t("Mover cita", "Move it")}
        </Button>
      </div>
    </div>
  );
}

function BookingPanel({ draft, onClose }: { draft: BookingDraft; onClose: () => void }) {
  const { t, format, language, clinic, now, addPatient, book, notify, remind } = useDemo();
  const [patientId, setPatientId] = useState(draft.patientId);
  const [query, setQuery] = useState("");
  const [doctorId, setDoctorId] = useState(draft.doctorId ?? "gen");
  const offered = services.filter((service) => service.doctorId === doctorId);
  const [serviceId, setServiceId] = useState(offered[0].id);
  const [day, setDay] = useState(draft.day ?? 0);
  const [start, setStart] = useState(draft.start);
  const [askNow, setAskNow] = useState(true);
  const service = offered.find((item) => item.id === serviceId) ?? offered[0];
  const slots = freeSlots(clinic, doctorId, day, service.minutes, now);
  const chosen = start !== undefined && slots.includes(start) ? start : undefined;
  const patient = patientId ? clinic.patients[patientId - 1] : undefined;
  const matches = query
    ? clinic.patients.filter((item) => normalize(item.name).includes(normalize(query))).slice(0, 5)
    : clinic.patients.slice(12, 16);

  const save = (event: SubmitEvent) => {
    event.preventDefault();
    if (!patient || chosen === undefined) return;
    const id = book({ day, start: chosen, patientId: patient.id, serviceId: service.id }, patient.name);
    notify(t("Cita guardada", "Appointment saved"));
    if (askNow) setTimeout(() => remind([id]), 0);
    onClose();
  };

  return (
    <Dialog title={t("Nueva cita", "New appointment")} onClose={onClose} side>
      <form onSubmit={save} className="space-y-6">
        <div>
          <p className="mb-1.5 text-sm font-medium">{t("Paciente", "Patient")}</p>
          {patient ? (
            <div className="flex items-center gap-3 rounded-xl bg-ui-tint p-3">
              <Avatar name={patient.name} />
              <span className="min-w-0 flex-1 truncate font-medium">{patient.name}</span>
              <Button kind="ghost" onClick={() => setPatientId(undefined)}>{t("Cambiar", "Change")}</Button>
            </div>
          ) : (
            <div className="rounded-xl border border-ui-line">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ui-soft" aria-hidden="true" />
                <input
                  data-focus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("Buscar o crear paciente", "Find or add a patient")}
                  aria-label={t("Buscar o crear paciente", "Find or add a patient")}
                  className="min-h-11 w-full rounded-t-xl bg-transparent pl-9 pr-3 text-base sm:text-sm"
                />
              </div>
              <ul className="border-t border-ui-line p-1">
                {matches.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setPatientId(item.id)}
                      className="flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm hover:bg-ui-sunken"
                    >
                      <Avatar name={item.name} size={28} />
                      <span className="flex-1 truncate">{item.name}</span>
                      <span className="text-ui-soft">{item.age} {t("años", "yrs")}</span>
                    </button>
                  </li>
                ))}
                {query.trim().length > 2 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => setPatientId(addPatient(query.trim()))}
                      className="flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm font-medium text-ui-accent-ink hover:bg-ui-tint"
                    >
                      <span className="flex size-7 items-center justify-center rounded-full bg-ui-tint"><Plus size={15} /></span>
                      <span className="truncate">{t(`Crear a "${query.trim()}"`, `Add "${query.trim()}"`)}</span>
                    </button>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <Field label={t("Profesional", "Doctor")}>
          <select className={fieldClass} value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
            {doctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.name} ({doctor.specialty[language]})
              </option>
            ))}
          </select>
        </Field>

        <div role="group" aria-label={t("Servicio", "Service")} className="space-y-2">
          <p className="text-sm font-medium">{t("Servicio", "Service")}</p>
          {offered.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === service.id}
              onClick={() => setServiceId(item.id)}
              className={clsx(
                "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm",
                item.id === service.id ? "border-ui-accent bg-ui-tint" : "border-ui-line hover:bg-ui-sunken"
              )}
            >
              <span>
                <span className="block font-medium">{item.name[language]}</span>
                <span className="text-ui-soft">{item.minutes} min</span>
              </span>
              <span className="font-semibold">{format.money(item.price)}</span>
            </button>
          ))}
        </div>

        <div>
          <Field label={t("Día y hora", "Day and time")}>
            <DaySelect value={day} onChange={setDay} />
          </Field>
          <div className="mt-3">
            <SlotPicker slots={slots} value={chosen} onChange={setStart} />
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={askNow}
            onChange={(event) => setAskNow(event.target.checked)}
            className="size-4 accent-[var(--ui-accent)]"
          />
          {t("Pedir confirmación por WhatsApp", "Ask to confirm by message")}
        </label>

        <Button type="submit" kind="main" className="min-h-11 w-full" disabled={!patient || chosen === undefined}>
          {t("Guardar cita", "Save appointment")}
        </Button>
      </form>
    </Dialog>
  );
}

function PaymentDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const { t, format, language, clinic, now, pay, send, notify } = useDemo();
  const labels = useLabels();
  const item = clinic.appointments.find((appointment) => appointment.id === id)!;
  const patient = clinic.patients[item.patientId - 1];
  const [due] = useState(balanceOf(item));
  const [lines, setLines] = useState<{ method: Method; amount: string }[]>([
    { method: "mobile", amount: String(due) },
  ]);
  const [isPaid, setIsPaid] = useState(false);
  const total = lines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0);
  const isValid = total > 0 && total <= due && lines.every((line) => Number(line.amount) > 0);
  const update = (index: number, change: Partial<(typeof lines)[number]>) =>
    setLines(lines.map((line, i) => (i === index ? { ...line, ...change } : line)));

  if (isPaid) {
    return (
      <Dialog title={t("Recibo", "Receipt")} onClose={onClose}>
        <div className="mb-5 text-center">
          <svg viewBox="0 0 56 56" className="mx-auto size-16" aria-hidden="true">
            <circle cx="28" cy="28" r="26" fill="var(--ui-tint)" />
            <path d="M17 29l8 8 15-17" fill="none" stroke="var(--st-done)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="demo-draw" />
          </svg>
          <p className="mt-2 text-lg font-semibold">
            {t("Pago registrado", "Payment recorded")}
          </p>
        </div>
        <div className="demo-print mb-5 rounded-xl border border-dashed border-ui-line bg-ui-card p-5 text-sm">
          <div className="mb-4 flex justify-between gap-4">
            <div>
              <p className="font-semibold">{t("Consultorio Demo", "Demo Clinic")}</p>
              <p className="text-ui-soft">
                {format.day(0, { day: "numeric", month: "short", year: "numeric" })}, {format.time(now)}
              </p>
            </div>
            <p className="shrink-0 text-ui-soft">{t("Recibo de prueba", "Sample receipt")}</p>
          </div>
          <p className="mb-3 font-medium">{patient.name}</p>
          <p className="flex justify-between border-t border-ui-line py-2">
            <span>{serviceById(item.serviceId).name[language]}</span>
            <span className="tabular-nums">{format.money(item.price)}</span>
          </p>
          {lines.map((line, index) => (
            <p key={index} className="flex justify-between py-1 text-ui-soft">
              <span>{labels.method(line.method)}</span>
              <span className="tabular-nums">{format.money(Number(line.amount))}</span>
            </p>
          ))}
          <p className="mt-2 flex justify-between border-t border-ui-line pt-3 text-base font-semibold">
            <span>{total < due ? t("Queda por pagar", "Still due") : t("Pagado", "Paid")}</span>
            <span className="tabular-nums">{format.money(total < due ? due - total : total)}</span>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => window.print()}>
            <Printer size={16} />
            {t("Imprimir", "Print")}
          </Button>
          <Button
            kind="main"
            onClick={() => {
              send(
                patient.id,
                t(
                  `Hola ${firstName(patient.name)}, recibimos tu pago de ${format.money(total)}. ¡Gracias!`,
                  `Hi ${firstName(patient.name)}, we received your payment of ${format.money(total)}. Thank you!`
                )
              );
              notify(t("Recibo enviado (simulado)", "Receipt sent (simulated)"));
              onClose();
            }}
          >
            <MessageCircle size={16} />
            {t("Enviar recibo", "Send receipt")}
          </Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title={t("Registrar pago", "Record payment")} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!isValid) return;
          pay(id, lines.map((line) => ({ method: line.method, amount: Number(line.amount) })));
          setIsPaid(true);
        }}
      >
        <div className="mb-5 flex items-center gap-3">
          <Avatar name={patient.name} />
          <div className="min-w-0">
            <p className="truncate font-medium">{patient.name}</p>
            <p className="text-sm text-ui-soft">{serviceById(item.serviceId).name[language]}</p>
          </div>
        </div>
        <div className="mb-5 rounded-xl bg-ui-sunken p-4 text-center">
          <p className="text-sm text-ui-soft">{t("Total a cobrar", "Amount due")}</p>
          <p className="text-4xl font-semibold tracking-tight">{format.money(due)}</p>
          {language === "es" && (
            <p className="mt-1 text-sm text-ui-soft">
              {format.bolivars(due)} a una tasa de ejemplo de {format.bolivars(1)}
            </p>
          )}
        </div>
        <ul className="space-y-3">
          {lines.map((line, index) => (
            <li key={index} className="flex items-end gap-2">
              <div className="flex-1">
                <Field label={t("Forma de pago", "Method")}>
                  <select
                    className={fieldClass}
                    value={line.method}
                    onChange={(event) => update(index, { method: event.target.value as Method })}
                  >
                    {METHODS.map((method) => (
                      <option key={method} value={method}>{labels.method(method)}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="w-28">
                <Field label={t("Monto (USD)", "Amount (USD)")}>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={due}
                    step={1}
                    required
                    className={fieldClass}
                    value={line.amount}
                    onChange={(event) => update(index, { amount: event.target.value })}
                  />
                </Field>
              </div>
              {lines.length > 1 && (
                <Button
                  kind="ghost"
                  className="min-h-10 px-2"
                  label={t("Quitar", "Remove")}
                  onClick={() => setLines(lines.filter((_, i) => i !== index))}
                >
                  <Trash2 size={16} />
                </Button>
              )}
            </li>
          ))}
        </ul>
        {lines.length < 3 && (
          <Button
            kind="ghost"
            className="-ml-3 mt-2"
            onClick={() => {
              // Splitting a payment that already covers everything starts from halves.
              const rest = due - total;
              const half = Math.floor(due / 2);
              setLines(
                rest > 0
                  ? [...lines, { method: "cash", amount: String(rest) }]
                  : [
                      { method: lines[0].method, amount: String(due - half) },
                      { method: "cash", amount: String(half) },
                    ]
              );
            }}
          >
            <Plus size={16} />
            {t("Dividir en otra forma de pago", "Split with another method")}
          </Button>
        )}
        <p className={clsx("mt-3 text-sm", total > due ? "text-ui-danger" : "text-ui-soft")} role="status">
          {total > due
            ? t(`Son ${format.money(total - due)} de más.`, `That is ${format.money(total - due)} too much.`)
            : total < due
              ? t(`Quedarán ${format.money(due - total)} por pagar.`, `${format.money(due - total)} will remain due.`)
              : t("Cubre el total.", "Covers the full amount.")}
        </p>
        <Button type="submit" kind="main" className="mt-4 min-h-11 w-full" disabled={!isValid}>
          {t("Registrar", "Record")} {format.money(total)}
        </Button>
      </form>
    </Dialog>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const { t, clinic, summaries, format, go, setOverlay } = useDemo();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const actions = [
      { label: t("Nueva cita", "New appointment"), icon: CalendarPlus, run: () => setOverlay({ kind: "booking", draft: {} }) },
      { label: t("Ir a Inicio", "Go to Home"), icon: Home, run: () => go("home") },
      { label: t("Ir a Agenda", "Go to Schedule"), icon: CalendarDays, run: () => go("agenda") },
      { label: t("Ir a Pacientes", "Go to Patients"), icon: Users, run: () => go("patients") },
      { label: t("Ir a Mensajes", "Go to Messages"), icon: MessageCircle, run: () => go("messages") },
      { label: t("Ir a Cobros", "Go to Billing"), icon: CircleDollarSign, run: () => go("billing") },
      { label: t("Ir a Reportes", "Go to Reports"), icon: BarChart3, run: () => go("reports") },
    ].map((action) => ({ ...action, detail: "" }));
    const text = normalize(query);
    if (!text) return actions;
    return [
      ...clinic.patients
        .filter((patient) => normalize(patient.name).includes(text) || patient.phone.includes(text))
        .slice(0, 6)
        .map((patient) => {
          const { balance, seen } = summaries.get(patient.id)!;
          return {
            label: patient.name,
            detail: balance > 0 ? `${t("Debe", "Owes")} ${format.money(balance)}` : `${seen} ${t("visitas", "visits")}`,
            icon: User,
            run: () => go("patients", patient.id),
          };
        }),
      ...actions.filter((action) => normalize(action.label).includes(text)),
    ];
  }, [clinic.patients, format, go, query, setOverlay, summaries, t]);

  useEffect(() => {
    list.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const run = (position: number) => {
    const result = results[position];
    if (!result) return;
    onClose();
    result.run();
  };

  return (
    <Dialog title={t("Buscar", "Search")} onClose={onClose} bare className="!mt-[12vh] max-w-lg">
      <div className="flex items-center gap-3 border-b border-ui-line px-4">
        <Search size={18} className="text-ui-soft" aria-hidden="true" />
        <input
          data-focus
          role="combobox"
          aria-expanded="true"
          aria-controls="demo-results"
          aria-activedescendant={results.length ? `demo-result-${index}` : undefined}
          aria-label={t("Buscar pacientes o acciones", "Search patients or actions")}
          placeholder={t("Buscar pacientes o acciones", "Search patients or actions")}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") run(index);
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
            if (!step || results.length === 0) return;
            event.preventDefault();
            setIndex((index + step + results.length) % results.length);
          }}
          className="demo-plain min-h-14 flex-1 bg-transparent text-base"
        />
        <Button kind="ghost" className="px-2" onClick={onClose} label={t("Cerrar", "Close")}>
          <X size={18} />
        </Button>
      </div>
      <ul ref={list} id="demo-results" role="listbox" className="max-h-80 overflow-y-auto p-2">
        {results.map((result, position) => (
          <li
            key={result.label}
            id={`demo-result-${position}`}
            role="option"
            aria-selected={position === index}
            onPointerMove={() => setIndex(position)}
            onClick={() => run(position)}
            className={clsx(
              "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5",
              position === index && "bg-ui-tint"
            )}
          >
            <result.icon size={17} className="text-ui-soft" aria-hidden="true" />
            <span className="flex-1 truncate">{result.label}</span>
            <span className="text-sm text-ui-soft">{result.detail}</span>
            {position === index && <Check size={15} className="text-ui-accent-ink" aria-hidden="true" />}
          </li>
        ))}
        {results.length === 0 && (
          <li className="p-6 text-center text-ui-soft">{t("Sin resultados", "No results")}</li>
        )}
      </ul>
    </Dialog>
  );
}
