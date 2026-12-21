import { useState } from "react";
import { clsx } from "clsx";
import {
  ArrowLeft,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Search,
  TriangleAlert,
} from "lucide-react";
import {
  allergies,
  balanceOf,
  conditions,
  doctorById,
  serviceById,
  vitalsOf,
  type Patient,
} from "./data";
import { useDemo } from "./DemoContext";
import { normalize } from "./Overlays";
import { TrendChart } from "./charts";
import { Avatar, Button, Card, PageHeader, Segmented, StatusChip, fieldClass } from "./ui";

const PAGE = 10;
type Filter = "all" | "debt" | "new" | "away";

export function Patients() {
  const { route, clinic } = useDemo();
  const patient = route.id ? clinic.patients[route.id - 1] : undefined;
  return patient ? <Profile key={patient.id} patient={patient} /> : <Directory />;
}

function Directory() {
  const { t, format, clinic, summaries, go } = useDemo();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(0);

  const isIn: Record<Filter, (patient: Patient) => boolean> = {
    all: () => true,
    debt: (patient) => summaries.get(patient.id)!.balance > 0,
    new: (patient) => summaries.get(patient.id)!.seen <= 1,
    away: (patient) => {
      const { last, next } = summaries.get(patient.id)!;
      return !next && last !== undefined && last.day < -90;
    },
  };
  const count = (key: Filter) => clinic.patients.filter(isIn[key]).length;
  const matches = clinic.patients
    .filter(
      (patient) =>
        isIn[filter](patient) &&
        (normalize(patient.name).includes(normalize(query)) || patient.phone.includes(query.trim()))
    )
    .sort((a, b) => (summaries.get(b.id)!.last?.day ?? -999) - (summaries.get(a.id)!.last?.day ?? -999));
  const pages = Math.max(1, Math.ceil(matches.length / PAGE));
  const rows = matches.slice(page * PAGE, (page + 1) * PAGE);
  const date = (day?: number) =>
    day === undefined
      ? "–"
      : day === 0
        ? t("Hoy", "Today")
        : format.day(day, { day: "numeric", month: "short" });

  return (
    <>
      <PageHeader
        title={t("Pacientes", "Patients")}
        note={`${format.number(clinic.patients.length)} ${t("fichas", "records")}`}
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ui-soft" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
            placeholder={t("Nombre o teléfono", "Name or phone")}
            aria-label={t("Buscar paciente", "Search patients")}
            className={clsx(fieldClass, "!pl-9")}
          />
        </div>
        <Segmented
          label={t("Filtro", "Filter")}
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setPage(0);
          }}
          options={[
            { value: "all", label: t("Todos", "All") },
            { value: "debt", label: `${t("Con deuda", "Owing")} (${count("debt")})` },
            { value: "new", label: `${t("Nuevos", "New")} (${count("new")})` },
            { value: "away", label: `${t("Sin volver", "Not back")} (${count("away")})` },
          ]}
        />
      </div>
      {filter === "away" && (
        <p className="mb-4 text-sm text-ui-soft">
          {t(
            "Pacientes que no vienen desde hace más de 90 días y no tienen cita.",
            "Patients who have not come in over 90 days and have nothing booked."
          )}
        </p>
      )}

      <Card className="!p-0">
        <table className="w-full text-sm">
          <thead className="text-left text-ui-soft">
            <tr className="border-b border-ui-line">
              <th className="px-4 py-3 font-medium sm:px-5">{t("Paciente", "Patient")}</th>
              <th className="hidden px-3 py-3 font-medium lg:table-cell">{t("Teléfono", "Phone")}</th>
              <th className="hidden px-3 py-3 text-right font-medium md:table-cell">{t("Visitas", "Visits")}</th>
              <th className="hidden px-3 py-3 font-medium sm:table-cell">{t("Última", "Last")}</th>
              <th className="hidden px-3 py-3 font-medium sm:table-cell">{t("Próxima", "Next")}</th>
              <th className="px-4 py-3 text-right font-medium sm:px-5">{t("Saldo", "Balance")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((patient) => {
              const { seen, last, next, balance } = summaries.get(patient.id)!;
              return (
                <tr
                  key={patient.id}
                  onClick={() => go("patients", patient.id)}
                  className="cursor-pointer border-b border-ui-line last:border-0 hover:bg-ui-sunken"
                >
                  <td className="px-4 py-2.5 sm:px-5">
                    <span className="flex items-center gap-3">
                      <Avatar name={patient.name} />
                      <span className="min-w-0">
                        <a
                          href={`#/patients/${patient.id}`}
                          onClick={(event) => event.stopPropagation()}
                          className="block font-medium"
                        >
                          {patient.name}
                        </a>
                        <span className="text-ui-soft">
                          {patient.age} {t("años", "yrs")}
                          {patient.condition && `, ${conditions[patient.condition][t("es", "en") as "es" | "en"].toLowerCase()}`}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="hidden px-3 tabular-nums text-ui-soft lg:table-cell">{patient.phone}</td>
                  <td className="hidden px-3 text-right tabular-nums md:table-cell">{seen}</td>
                  <td className="hidden px-3 sm:table-cell">{date(last?.day)}</td>
                  <td className="hidden px-3 sm:table-cell">{date(next?.day)}</td>
                  <td className="px-4 text-right tabular-nums sm:px-5">
                    {balance > 0 ? (
                      <span className="font-semibold">{format.money(balance)}</span>
                    ) : (
                      <span className="text-ui-soft">{t("Al día", "Paid")}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="p-10 text-center text-ui-soft">
            {t("Nadie coincide con esa búsqueda.", "Nobody matches that search.")}
          </p>
        )}
      </Card>
      <div className="mt-4 flex items-center justify-between text-sm text-ui-soft">
        <span>
          {t("Página", "Page")} {page + 1} {t("de", "of")} {pages}
        </span>
        <span className="flex gap-2">
          <Button disabled={page === 0} onClick={() => setPage(page - 1)} label={t("Anterior", "Previous")}>
            <ChevronLeft size={16} />
          </Button>
          <Button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} label={t("Siguiente", "Next")}>
            <ChevronRight size={16} />
          </Button>
        </span>
      </div>
    </>
  );
}

function Profile({ patient }: { patient: Patient }) {
  const { t, format, language, clinic, summaries, go, setOverlay } = useDemo();
  const [measure, setMeasure] = useState<"pressure" | "weight">("pressure");
  const { visits, seen, balance, total, next } = summaries.get(patient.id)!;
  const vitals = vitalsOf(patient, visits.filter((visit) => visit.day < 0));
  const latest = vitals[vitals.length - 1];
  const history = visits
    .filter((visit) => visit.day <= 0 && visit.status !== "cancelled")
    .sort((a, b) => b.day - a.day || b.start - a.start);
  const labels = vitals.map((item) => format.day(item.day, { day: "numeric", month: "short" }));

  return (
    <>
      <Button kind="ghost" className="-ml-3 mb-3" onClick={() => go("patients")}>
        <ArrowLeft size={16} />
        {t("Pacientes", "Patients")}
      </Button>
      <Card className="mb-4">
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <Avatar name={patient.name} size={68} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">{patient.name}</h1>
            <p className="text-ui-soft">
              {patient.age} {t("años", "years old")}, {t("sangre", "blood type")} {patient.blood},{" "}
              <span className="whitespace-nowrap">{patient.phone}</span>
            </p>
            <p className="mt-2 flex flex-wrap gap-2 text-sm">
              {patient.allergy && (
                <span className="demo-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium" style={{ "--st": "var(--st-noshow)" } as React.CSSProperties}>
                  <TriangleAlert size={14} className="text-ui-danger" aria-hidden="true" />
                  {t("Alergia:", "Allergy:")} {allergies[patient.allergy][language]}
                </span>
              )}
              {patient.condition && (
                <span className="rounded-full bg-ui-sunken px-2.5 py-1">{conditions[patient.condition][language]}</span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => go("messages", patient.id)}>
              <MessageCircle size={16} />
              {t("Mensaje", "Message")}
            </Button>
            <Button kind="main" onClick={() => setOverlay({ kind: "booking", draft: { patientId: patient.id } })}>
              <CalendarPlus size={16} />
              {t("Agendar", "Book")}
            </Button>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-ui-line pt-5 md:grid-cols-4">
          {[
            [t("Visitas", "Visits"), String(seen)],
            [t("Total pagado", "Total paid"), format.money(total)],
            [t("Saldo pendiente", "Balance due"), format.money(balance)],
            [
              t("Próxima cita", "Next visit"),
              next
                ? next.day === 0
                  ? `${t("Hoy", "Today")}, ${format.time(next.start)}`
                  : format.day(next.day, { day: "numeric", month: "short" })
                : t("Sin agendar", "None"),
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-ui-soft">{label}</dt>
              <dd className="mt-0.5 text-lg font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[1.25fr_1fr]">
        <Card
          title={t("Signos vitales", "Vital signs")}
          note={
            latest &&
            t(
              `Última visita: ${latest.systolic}/${latest.diastolic}, ${latest.weight} kg, ${latest.pulse} lpm. Cada punto es una visita.`,
              `Last visit: ${latest.systolic}/${latest.diastolic}, ${latest.weight} kg, ${latest.pulse} bpm. Each point is a visit.`
            )
          }
          action={
            vitals.length > 1 && (
              <Segmented
                label={t("Medida", "Measure")}
                value={measure}
                onChange={setMeasure}
                options={[
                  { value: "pressure", label: t("Presión", "Pressure") },
                  { value: "weight", label: t("Peso", "Weight") },
                ]}
              />
            )
          }
        >
          {vitals.length > 1 ? (
            <TrendChart
              key={measure}
              title={measure === "pressure" ? t("Presión arterial (mmHg)", "Blood pressure (mmHg)") : t("Peso (kg)", "Weight (kg)")}
              labels={labels}
              zoomed
              endLabels={measure === "pressure"}
              format={(value) => String(Math.round(value * 10) / 10)}
              series={
                measure === "pressure"
                  ? [
                      { name: t("Sistólica", "Systolic"), color: "var(--c1)", values: vitals.map((v) => v.systolic) },
                      { name: t("Diastólica", "Diastolic"), color: "var(--c3)", values: vitals.map((v) => v.diastolic) },
                    ]
                  : [{ name: t("kg", "kg"), color: "var(--c1)", values: vitals.map((v) => v.weight), area: true }]
              }
            />
          ) : (
            <p className="py-8 text-center text-ui-soft">
              {t("La evolución aparece a partir de la segunda visita.", "The trend appears after the second visit.")}
            </p>
          )}
        </Card>

        <Card title={t("Historia", "History")}>
          {history.length === 0 ? (
            <p className="text-ui-soft">{t("Todavía no tiene visitas.", "No visits yet.")}</p>
          ) : (
            <ol className="relative max-h-[420px] space-y-5 overflow-y-auto pl-5 pr-1">
              {history.map((visit) => {
                const note = clinic.notes[visit.id];
                const due = balanceOf(visit);
                return (
                  <li key={visit.id} className="relative">
                    <span
                      className="absolute -left-5 top-1.5 size-2.5 rounded-full"
                      style={{ background: doctorById(visit.doctorId).color }}
                    />
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium">{serviceById(visit.serviceId).name[language]}</p>
                        <p className="text-sm text-ui-soft">
                          {visit.day === 0 ? t("Hoy", "Today") : format.day(visit.day, { day: "numeric", month: "long" })}, {doctorById(visit.doctorId).name}
                        </p>
                        {note && (
                          <p className="mt-1.5 text-sm">
                            {[...note.diagnosis, ...note.prescriptions.map((item) => item.drug), note.notes].filter(Boolean).join(". ")}
                          </p>
                        )}
                      </div>
                      {due > 0 ? (
                        <Button kind="main" onClick={() => setOverlay({ kind: "payment", id: visit.id })}>
                          {t("Cobrar", "Collect")} {format.money(due)}
                        </Button>
                      ) : visit.status === "done" ? (
                        <span className="shrink-0 text-sm text-ui-soft">{format.money(visit.paid)}</span>
                      ) : (
                        <StatusChip status={visit.status} />
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
