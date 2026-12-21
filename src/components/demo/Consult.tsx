import { useState } from "react";
import { clsx } from "clsx";
import { ArrowLeft, Check, Pill, Plus, Printer, Stethoscope, Trash2, TriangleAlert } from "lucide-react";
import {
  allergies,
  conditions,
  doctorById,
  serviceById,
  vitalsOf,
  type Allergy,
  type Appointment,
  type Note,
} from "./data";
import { useDemo } from "./DemoContext";
import { Avatar, Button, Card, Field, fieldClass } from "./ui";

type Text = [es: string, en: string];

const DIAGNOSES: Text[] = [
  ["Hipertensión controlada", "Controlled hypertension"],
  ["Infección respiratoria", "Respiratory infection"],
  ["Cefalea tensional", "Tension headache"],
  ["Gastritis", "Gastritis"],
  ["Control sano", "Healthy check-up"],
];

const PHRASES: Text[] = [
  ["Refiere mejoría desde la última visita.", "Reports improvement since the last visit."],
  ["Buen estado general.", "Good general condition."],
  ["Se indica control en 30 días.", "Follow-up advised in 30 days."],
];

/** Sample catalogue. The allergy marks which drugs trigger a warning. */
const DRUGS: { name: Text; dose: Text; days: string; allergy?: Allergy }[] = [
  { name: ["Amoxicilina 500 mg", "Amoxicillin 500 mg"], dose: ["1 cápsula cada 8 horas", "1 capsule every 8 hours"], days: "7", allergy: "penicillin" },
  { name: ["Azitromicina 500 mg", "Azithromycin 500 mg"], dose: ["1 tableta al día", "1 tablet a day"], days: "3" },
  { name: ["Losartán 50 mg", "Losartan 50 mg"], dose: ["1 tableta cada mañana", "1 tablet every morning"], days: "30" },
  { name: ["Ibuprofeno 400 mg", "Ibuprofen 400 mg"], dose: ["1 tableta cada 8 horas", "1 tablet every 8 hours"], days: "5", allergy: "nsaid" },
  { name: ["Acetaminofén 500 mg", "Acetaminophen 500 mg"], dose: ["1 tableta cada 8 horas", "1 tablet every 8 hours"], days: "5" },
];

export function Consult() {
  const { route, clinic, t, go } = useDemo();
  const item = clinic.appointments.find((appointment) => appointment.id === route.id);
  if (!item) {
    return (
      <Card>
        <p className="mb-4">{t("Esta consulta ya no existe.", "This visit no longer exists.")}</p>
        <Button onClick={() => go("agenda")}>{t("Ir a la agenda", "Go to the schedule")}</Button>
      </Card>
    );
  }
  return <Visit key={item.id} item={item} />;
}

function Visit({ item }: { item: Appointment }) {
  const { t, format, language, clinic, now, summaries, go, finishVisit, setOverlay, notify } = useDemo();
  const patient = clinic.patients[item.patientId - 1];
  const doctor = doctorById(item.doctorId);
  const vitals = vitalsOf(patient, summaries.get(patient.id)!.visits.filter((visit) => visit.day < 0));
  const previous = vitals[vitals.length - 1];
  const [note, setNote] = useState<Note>(
    clinic.notes[item.id] ?? {
      systolic: "", diastolic: "", weight: "", pulse: "",
      notes: "", diagnosis: [], prescriptions: [],
    }
  );
  const isDone = item.status === "done";
  const change = (part: Partial<Note>) => setNote({ ...note, ...part });
  const drugOf = (name: string) => DRUGS.find((drug) => t(...drug.name) === name);
  const clash = note.prescriptions.find(
    ({ drug }) => patient.allergy !== undefined && drugOf(drug)?.allergy === patient.allergy
  );
  const systolic = Number(note.systolic);

  const measures: { key: "systolic" | "diastolic" | "weight" | "pulse"; label: string; unit: string }[] = [
    { key: "systolic", label: t("Sistólica", "Systolic"), unit: "mmHg" },
    { key: "diastolic", label: t("Diastólica", "Diastolic"), unit: "mmHg" },
    { key: "weight", label: t("Peso", "Weight"), unit: "kg" },
    { key: "pulse", label: t("Pulso", "Pulse"), unit: t("lpm", "bpm") },
  ];

  const finish = () => {
    finishVisit(item.id, note);
    if (item.paid < item.price) setOverlay({ kind: "payment", id: item.id });
    else notify(t("Consulta guardada", "Visit saved"));
  };

  return (
    <>
      <Button kind="ghost" className="-ml-3 mb-3" onClick={() => go("agenda")}>
        <ArrowLeft size={16} />
        {t("Agenda", "Schedule")}
      </Button>
      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={patient.name} doctorId={doctor.id} size={52} />
          <div className="min-w-0 flex-1 basis-44">
            <h1 className="text-xl font-semibold tracking-tight">{patient.name}</h1>
            <p className="text-sm text-ui-soft">
              {patient.age} {t("años", "years old")}
              {patient.condition && `, ${conditions[patient.condition][language].toLowerCase()}`}, {serviceById(item.serviceId).name[language].toLowerCase()} {t("con", "with")} {doctor.name}
            </p>
          </div>
          {isDone ? (
            <span className="flex items-center gap-2 text-sm font-medium">
              <Check size={17} style={{ color: "var(--st-done)" }} />
              {t("Consulta finalizada", "Visit complete")}
            </span>
          ) : (
            <span className="rounded-full bg-ui-tint px-3 py-1.5 text-sm font-medium tabular-nums text-ui-accent-ink">
              {Math.max(0, now - Math.max(item.start, item.arrived ?? 0))} min {t("en consulta", "in progress")}
            </span>
          )}
        </div>
        {patient.allergy && (
          <p className="demo-chip mt-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium" style={{ "--st": "var(--st-noshow)" } as React.CSSProperties}>
            <TriangleAlert size={16} className="shrink-0 text-ui-danger" aria-hidden="true" />
            {t("Alergia registrada:", "Known allergy:")} {allergies[patient.allergy][language]}
          </p>
        )}
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0 space-y-4">
          <Card
            title={t("Signos vitales", "Vital signs")}
            action={
              previous && !note.systolic && (
                <Button
                  kind="ghost"
                  className="-mr-2 -mt-1.5"
                  onClick={() =>
                    change({
                      systolic: String(previous.systolic - 4),
                      diastolic: String(previous.diastolic - 2),
                      weight: String(previous.weight),
                      pulse: String(previous.pulse),
                    })
                  }
                >
                  {t("Rellenar ejemplo", "Fill in sample")}
                </Button>
              )
            }
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {measures.map(({ key, label, unit }) => (
                <div key={key}>
                  <Field label={`${label} (${unit})`}>
                    <input
                      inputMode="decimal"
                      value={note[key]}
                      onChange={(event) => change({ [key]: event.target.value.replace(/[^\d.]/g, "") })}
                      className={clsx(fieldClass, "tabular-nums")}
                    />
                  </Field>
                  {previous && (
                    <p className="mt-1 text-xs text-ui-soft">
                      {t("Antes:", "Before:")} {previous[key]}
                    </p>
                  )}
                </div>
              ))}
            </div>
            {systolic >= 140 && (
              <p className="mt-3 flex items-center gap-2 text-sm" role="status">
                <TriangleAlert size={15} style={{ color: "var(--st-pending)" }} aria-hidden="true" />
                {t("Sistólica de 140 o más.", "Systolic is 140 or higher.")}
              </p>
            )}
          </Card>

          <Card title={t("Diagnóstico y notas", "Diagnosis and notes")}>
            <div className="mb-4 flex flex-wrap gap-2">
              {DIAGNOSES.map((text) => {
                const name = t(...text);
                const isOn = note.diagnosis.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() =>
                      change({
                        diagnosis: isOn ? note.diagnosis.filter((d) => d !== name) : [...note.diagnosis, name],
                      })
                    }
                    className={clsx(
                      "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm",
                      isOn ? "border-ui-accent bg-ui-tint font-medium" : "border-ui-line hover:bg-ui-sunken"
                    )}
                  >
                    {isOn && <Check size={14} aria-hidden="true" />}
                    {name}
                  </button>
                );
              })}
            </div>
            <textarea
              rows={4}
              value={note.notes}
              onChange={(event) => change({ notes: event.target.value })}
              aria-label={t("Notas de la consulta", "Visit notes")}
              placeholder={t("Escribe o toca una frase para añadirla", "Type, or tap a phrase to add it")}
              className={clsx(fieldClass, "py-2.5 leading-relaxed")}
            />
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {PHRASES.map((text) => (
                <button
                  key={text[1]}
                  type="button"
                  onClick={() => change({ notes: `${note.notes} ${t(...text)}`.trim() })}
                  className="inline-flex min-h-8 items-center gap-1 text-left text-sm text-ui-accent-ink hover:underline"
                >
                  <Plus size={14} className="shrink-0" aria-hidden="true" />
                  {t(...text)}
                </button>
              ))}
            </div>
          </Card>

          <Card title={t("Medicamentos", "Medication")} note={t("Catálogo de ejemplo", "Sample catalogue")}>
            <div className="flex flex-wrap gap-2">
              {DRUGS.filter((drug) => !note.prescriptions.some((p) => p.drug === t(...drug.name))).map((drug) => (
                <Button
                  key={drug.name[1]}
                  onClick={() =>
                    change({
                      prescriptions: [
                        ...note.prescriptions,
                        { drug: t(...drug.name), dose: t(...drug.dose), days: drug.days },
                      ],
                    })
                  }
                >
                  <Plus size={14} />
                  {t(...drug.name)}
                </Button>
              ))}
            </div>
            {clash && (
              <div role="alert" className="demo-chip demo-rise mt-4 rounded-xl p-4 text-sm" style={{ "--st": "var(--st-noshow)" } as React.CSSProperties}>
                <p className="flex items-center gap-2 font-semibold">
                  <TriangleAlert size={17} className="text-ui-danger" aria-hidden="true" />
                  {t("Cuidado: posible alergia", "Careful: possible allergy")}
                </p>
                <p className="mt-1">
                  {t(
                    `${patient.name} es alérgico a: ${allergies[patient.allergy!].es}. Revisa ${clash.drug}.`.replace("alérgico", patient.sex === "f" ? "alérgica" : "alérgico"),
                    `${patient.name} is allergic to ${allergies[patient.allergy!].en}. Review ${clash.drug}.`
                  )}
                </p>
                <Button
                  className="mt-3"
                  onClick={() => change({ prescriptions: note.prescriptions.filter((p) => p !== clash) })}
                >
                  {t("Quitar de la receta", "Remove it")}
                </Button>
              </div>
            )}
            {note.prescriptions.length > 0 && (
              <ul className="mt-4 space-y-3">
                {note.prescriptions.map((item, index) => (
                  <li key={item.drug} className="demo-rise flex flex-wrap items-center gap-2 rounded-xl bg-ui-sunken p-3">
                    <span className="w-full text-sm font-medium sm:w-44">{item.drug}</span>
                    <input
                      aria-label={t("Dosis", "Dose")}
                      value={item.dose}
                      onChange={(event) =>
                        change({ prescriptions: note.prescriptions.map((p, i) => (i === index ? { ...p, dose: event.target.value } : p)) })
                      }
                      className={clsx(fieldClass, "min-w-0 flex-1")}
                    />
                    <span className="flex items-center gap-1.5 text-sm text-ui-soft">
                      <input
                        aria-label={t("Días", "Days")}
                        inputMode="numeric"
                        value={item.days}
                        onChange={(event) =>
                          change({ prescriptions: note.prescriptions.map((p, i) => (i === index ? { ...p, days: event.target.value.replace(/\D/g, "") } : p)) })
                        }
                        className={clsx(fieldClass, "!w-14 text-center")}
                      />
                      {t("días", "days")}
                    </span>
                    <Button
                      kind="ghost"
                      className="px-2"
                      label={t("Quitar", "Remove")}
                      onClick={() => change({ prescriptions: note.prescriptions.filter((_, i) => i !== index) })}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-4 lg:sticky lg:top-24">
          <div className="demo-card demo-print relative overflow-hidden p-6">
            <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: doctor.color }} />
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold">{doctor.name}</p>
                <p className="text-sm text-ui-soft">{doctor.specialty[language]}</p>
              </div>
              <Stethoscope size={26} className="text-ui-soft" aria-hidden="true" />
            </div>
            <p className="flex justify-between gap-3 border-y border-ui-line py-2 text-sm">
              <span className="font-medium">{patient.name}</span>
              <span className="text-ui-soft">{format.day(0, { day: "numeric", month: "long", year: "numeric" })}</span>
            </p>
            {note.diagnosis.length > 0 && <p className="mt-4 text-sm">{note.diagnosis.join(", ")}</p>}
            {note.prescriptions.length > 0 ? (
              <ol className="my-5 space-y-4">
                {note.prescriptions.map((item) => (
                  <li key={item.drug} className="demo-rise flex gap-3">
                    <Pill size={17} className="mt-0.5 shrink-0 text-ui-soft" aria-hidden="true" />
                    <span>
                      <span className="block font-medium">{item.drug}</span>
                      <span className="text-sm text-ui-soft">
                        {item.dose} {t("por", "for")} {item.days || "–"} {t("días", "days")}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="my-10 text-center text-sm text-ui-soft">
                {t("La receta se arma sola mientras escribes.", "The prescription builds itself as you go.")}
              </p>
            )}
            <p className="border-t border-ui-line pt-3 text-xs text-ui-soft">
              {t("Receta de prueba, sin validez médica.", "Sample prescription, not medically valid.")}
            </p>
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <Button className="min-h-11" disabled={note.prescriptions.length === 0 || clash !== undefined} onClick={() => window.print()}>
              <Printer size={16} />
              {t("Imprimir", "Print")}
            </Button>
            {isDone ? (
              <Button kind="main" className="min-h-11" onClick={() => go("patients", patient.id)}>
                {t("Ver ficha", "Open record")}
              </Button>
            ) : (
              <Button kind="main" className="min-h-11" disabled={clash !== undefined} onClick={finish}>
                {t("Finalizar y cobrar", "Finish and collect")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
