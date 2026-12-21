import { useState } from "react";
import { clsx } from "clsx";
import { Check, MessageCircle } from "lucide-react";
import { balanceOf, firstName, serviceById } from "./data";
import { useDemo } from "./DemoContext";
import { BarRows, Stat } from "./charts";
import { Avatar, Button, Card, METHODS, PageHeader, Segmented, fieldClass, useLabels } from "./ui";

type Age = "all" | "week" | "month" | "old";
const inAge: Record<Age, (day: number) => boolean> = {
  all: () => true,
  week: (day) => day >= -7,
  month: (day) => day < -7 && day >= -30,
  old: (day) => day < -30,
};

export function Payments() {
  const { t, format, language, clinic, setOverlay, send, notify, go } = useDemo();
  const labels = useLabels();
  const [age, setAge] = useState<Age>("all");
  const [asked, setAsked] = useState<number[]>([]);

  const owed = clinic.appointments
    .filter((item) => balanceOf(item) > 0)
    .sort((a, b) => a.day - b.day || a.start - b.start);
  const sum = (key: Age) =>
    owed.filter((item) => inAge[key](item.day)).reduce((total, item) => total + balanceOf(item), 0);
  const today = clinic.payments.filter((payment) => payment.day === 0);
  const collected = today.reduce((total, payment) => total + payment.amount, 0);
  const visible = owed.filter((item) => inAge[age](item.day));

  return (
    <>
      <PageHeader title={t("Cobros", "Billing")} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label={t("Por cobrar", "Outstanding")} value={format.money(sum("all"))}>
          {owed.length} {t("visitas", "visits")}
        </Stat>
        <Stat label={t("Más de 30 días", "Over 30 days")} value={format.money(sum("old"))}>
          {Math.round((100 * sum("old")) / (sum("all") || 1))}% {t("del total", "of the total")}
        </Stat>
        <Stat label={t("Cobrado hoy", "Collected today")} value={format.money(collected)}>
          {language === "es" ? format.bolivars(collected) : `${today.length} payments`}
        </Stat>
        <Stat label={t("Pago promedio hoy", "Average payment today")} value={format.money(collected / (today.length || 1))}>
          {today.length} {t("pagos", "payments")}
        </Stat>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card title={t("Cuentas por cobrar", "Accounts receivable")}>
          <Segmented
            className="mb-3"
            label={t("Antigüedad", "Age")}
            value={age}
            onChange={setAge}
            options={[
              { value: "all", label: t("Todas", "All") },
              { value: "week", label: t("Esta semana", "This week") },
              { value: "month", label: t("8 a 30 días", "8 to 30 days") },
              { value: "old", label: t("+30 días", "30+ days") },
            ]}
          />
          {visible.length === 0 ? (
            <p className="py-8 text-center text-ui-soft">{t("No hay saldos en este rango.", "No balances in this range.")}</p>
          ) : (
            <ul className="max-h-[560px] divide-y divide-ui-line overflow-y-auto pr-1">
              {visible.map((item) => {
                const patient = clinic.patients[item.patientId - 1];
                const isAsked = asked.includes(item.id);
                return (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Avatar name={patient.name} />
                    <button type="button" className="min-w-0 flex-1 basis-44 text-left" onClick={() => go("patients", patient.id)}>
                      <span className="block truncate font-medium">{patient.name}</span>
                      <span className="block truncate text-sm text-ui-soft">
                        {serviceById(item.serviceId).name[language]},{" "}
                        {item.day === 0 ? t("hoy", "today") : t(`hace ${-item.day} ${item.day === -1 ? "día" : "días"}`, `${-item.day} ${item.day === -1 ? "day" : "days"} ago`)}
                      </span>
                    </button>
                    <span className="flex gap-2">
                      <Button
                        disabled={isAsked}
                        label={isAsked ? t("Recordatorio enviado", "Reminder sent") : t("Recordar saldo por WhatsApp", "Send a balance reminder")}
                        onClick={() => {
                          setAsked([...asked, item.id]);
                          send(
                            patient.id,
                            t(
                              `Hola ${firstName(patient.name)}, tienes un saldo pendiente de ${format.money(balanceOf(item))}. ¿Te ayudo con el pago?`,
                              `Hi ${firstName(patient.name)}, you have a balance of ${format.money(balanceOf(item))}. Can I help you pay it?`
                            ),
                            t("Hola, sí. Lo pago hoy mismo", "Hi, yes. I'll pay it today")
                          );
                          notify(t("Recordatorio enviado (simulado)", "Reminder sent (simulated)"));
                        }}
                      >
                        {isAsked ? <Check size={16} /> : <MessageCircle size={16} />}
                      </Button>
                      <Button kind="main" onClick={() => setOverlay({ kind: "payment", id: item.id })}>
                        {t("Cobrar", "Collect")} {format.money(balanceOf(item))}
                      </Button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="min-w-0 space-y-4">
          <CashClosing />
          <Card title={t("Pagos de hoy", "Today's payments")}>
            <ul className="max-h-80 divide-y divide-ui-line overflow-y-auto pr-1">
              {[...today]
                .sort((a, b) => b.minute - a.minute || b.id - a.id)
                .map((payment) => {
                  const visit = clinic.appointments.find((item) => item.id === payment.appointmentId)!;
                  return (
                    <li key={payment.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{clinic.patients[visit.patientId - 1].name}</span>
                        <span className="text-ui-soft">
                          {labels.method(payment.method)}, {format.time(payment.minute)}
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums">{format.money(payment.amount)}</span>
                    </li>
                  );
                })}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

function CashClosing() {
  const { t, format, clinic } = useDemo();
  const labels = useLabels();
  const [counted, setCounted] = useState("");
  const totals = METHODS.map((method) => ({
    method,
    total: clinic.payments
      .filter((payment) => payment.day === 0 && payment.method === method)
      .reduce((sum, payment) => sum + payment.amount, 0),
  }));
  const expected = totals.find((item) => item.method === "cash")!.total;
  const difference = Number(counted) - expected;

  return (
    <Card title={t("Cierre de caja", "Cash closing")} note={t("Lo recibido hoy por forma de pago", "Received today by payment method")}>
      <BarRows
        rows={totals.map(({ method, total }) => ({
          label: labels.method(method),
          value: total,
          text: format.money(total),
        }))}
      />
      <div className="mt-4 flex items-end gap-3 border-t border-ui-line pt-4">
        <label className="flex-1 text-sm">
          <span className="mb-1.5 block font-medium">{t("Efectivo contado (USD)", "Cash counted (USD)")}</span>
          <input
            inputMode="numeric"
            value={counted}
            onChange={(event) => setCounted(event.target.value.replace(/\D/g, ""))}
            placeholder={String(expected)}
            className={fieldClass}
          />
        </label>
        <p role="status" className={clsx("flex min-h-10 flex-1 items-center gap-1.5 text-sm font-medium", counted === "" && "text-ui-soft")}>
          {counted === "" ? (
            t(`Debe haber ${format.money(expected)}`, `Expected ${format.money(expected)}`)
          ) : difference === 0 ? (
            <>
              <Check size={16} style={{ color: "var(--st-done)" }} aria-hidden="true" />
              {t("La caja cuadra", "It balances")}
            </>
          ) : difference < 0 ? (
            t(`Faltan ${format.money(-difference)}`, `${format.money(-difference)} short`)
          ) : (
            t(`Sobran ${format.money(difference)}`, `${format.money(difference)} over`)
          )}
        </p>
      </div>
    </Card>
  );
}
