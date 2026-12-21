import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import {
  CLOSES,
  OPENS,
  closingTime,
  doctorById,
  doctors,
  isClosed,
  serviceById,
  services,
  weekday,
} from "./data";
import { useDemo } from "./DemoContext";
import { BarRows, Delta, Heatmap, Stat, TrendChart } from "./charts";
import { Button, Card, PageHeader, Segmented, useLabels } from "./ui";

/** Whole weeks, so both periods have the same working days. The value is the days per point. */
const PERIODS = { 7: 1, 28: 1, 91: 7 } as const;
type Period = keyof typeof PERIODS;

export function Reports() {
  const { t, format, language, clinic, mark } = useDemo();
  const labels = useLabels();
  const [period, setPeriod] = useState<Period>(28);
  const [doctorId, setDoctorId] = useState("all");

  const report = useMemo(() => {
    const doctorOf = new Map(clinic.appointments.map((item) => [item.id, item.doctorId]));
    const isMine = (id: string) => doctorId === "all" || id === doctorId;
    const staff = doctorId === "all" ? doctors.length : 1;

    const between = (from: number, to: number) => {
      const visits = clinic.appointments.filter(
        (item) => item.day >= from && item.day <= to && isMine(item.doctorId) && item.status !== "cancelled"
      );
      const payments = clinic.payments.filter(
        (payment) => payment.day >= from && payment.day <= to && isMine(doctorOf.get(payment.appointmentId)!)
      );
      const seen = visits.filter((item) => item.status === "done");
      const missed = visits.filter((item) => item.status === "noshow").length;
      let capacity = 0;
      for (let day = from; day <= to; day++) {
        if (!isClosed(day)) capacity += staff * (closingTime(day) - OPENS);
      }
      return {
        visits,
        payments,
        seen,
        missed,
        income: payments.reduce((total, payment) => total + payment.amount, 0),
        missRate: (100 * missed) / (seen.length + missed || 1),
        occupancy: (100 * seen.reduce((total, item) => total + item.minutes, 0)) / capacity,
      };
    };

    // Periods end yesterday: today is still in progress.
    const current = between(-period, -1);
    const previous = between(-2 * period, -period - 1);

    const size = PERIODS[period];
    const buckets = [];
    for (let from = -period; from < 0; from += size) {
      if (size === 1 && isClosed(from)) continue;
      const to = Math.min(-1, from + size - 1);
      const total = (offset: number) =>
        (offset ? previous : current).payments
          .filter((payment) => payment.day >= from - offset && payment.day <= to - offset)
          .reduce((sum, payment) => sum + payment.amount, 0);
      buckets.push({ from, now: total(0), before: total(period) });
    }

    const hours = Array.from({ length: (CLOSES - OPENS) / 60 }, (_, i) => OPENS + i * 60);
    const heat = [1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
      let days = 0;
      for (let day = -period; day < 0; day++) if (weekday(day) === dayOfWeek) days++;
      return hours.map((hour) => {
        const probe = -7 + ((dayOfWeek - weekday(-7) + 7) % 7);
        if (hour >= closingTime(probe) || days === 0) return null;
        const booked = current.seen
          .filter((item) => weekday(item.day) === dayOfWeek)
          .reduce(
            (total, item) =>
              total + Math.max(0, Math.min(item.start + item.minutes, hour + 60) - Math.max(item.start, hour)),
            0
          );
        return Math.min(1, booked / (60 * days * staff));
      });
    });
    return { current, previous, buckets, hours, heat };
  }, [clinic.appointments, clinic.payments, doctorId, period]);

  const { current, previous, buckets, hours, heat } = report;
  const growth = (now: number, before: number) => (before ? (100 * (now - before)) / before : 0);
  const shortDate = (day: number) => format.day(day, { day: "numeric", month: "short" });

  const byService = services
    .filter((service) => doctorId === "all" || service.doctorId === doctorId)
    .map((service) => {
      const visits = current.seen.filter((item) => item.serviceId === service.id);
      return { service, count: visits.length, income: visits.reduce((sum, item) => sum + item.paid, 0) };
    })
    .sort((a, b) => b.income - a.income);

  const byDoctor = doctors
    .filter((doctor) => doctorId === "all" || doctor.id === doctorId)
    .map((doctor) => {
      const visits = current.visits.filter((item) => item.doctorId === doctor.id);
      const seen = visits.filter((item) => item.status === "done");
      const missed = visits.filter((item) => item.status === "noshow").length;
      const income = seen.reduce((sum, item) => sum + item.paid, 0);
      return { doctor, seen: seen.length, missed, income, average: income / (seen.length || 1) };
    });

  const download = () => {
    const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const rows = [
      [t("Fecha", "Date"), t("Paciente", "Patient"), t("Profesional", "Doctor"), t("Servicio", "Service"), t("Estado", "Status"), t("Precio", "Price"), t("Pagado", "Paid")],
      ...current.visits.map((item) => [
        format.day(item.day, { year: "numeric", month: "2-digit", day: "2-digit" }),
        clinic.patients[item.patientId - 1].name,
        doctorById(item.doctorId).name,
        serviceById(item.serviceId).name[language],
        labels.status(item.status),
        item.price,
        item.paid,
      ]),
    ];
    // The mark at the start makes Excel read the accents correctly.
    const file = new Blob(["\uFEFF" + rows.map((row) => row.map(quote).join(",")).join("\n")], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = t("reporte-demo.csv", "demo-report.csv");
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <>
      <PageHeader
        title={t("Reportes", "Reports")}
        note={`${shortDate(-period)} – ${shortDate(-1)}, ${t("comparado con el período anterior", "compared with the previous period")}`}
      >
        <Button onClick={download}>
          <Download size={16} />
          {t("Descargar Excel (CSV)", "Download CSV")}
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-3">
        <Segmented
          label={t("Período", "Period")}
          value={period}
          onChange={(value) => {
            setPeriod(value);
            mark("report");
          }}
          options={[
            { value: 7, label: t("1 semana", "1 week") },
            { value: 28, label: t("4 semanas", "4 weeks") },
            { value: 91, label: t("13 semanas", "13 weeks") },
          ]}
        />
        <Segmented
          label={t("Profesional", "Doctor")}
          value={doctorId}
          onChange={(value) => {
            setDoctorId(value);
            mark("report");
          }}
          options={[
            { value: "all", label: t("Todos", "All") },
            ...doctors.map((doctor) => ({ value: doctor.id, label: doctor.specialty[language] })),
          ]}
        />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label={t("Ingresos", "Income")} value={format.money(current.income)}>
          <Delta value={growth(current.income, previous.income)} />
        </Stat>
        <Stat label={t("Visitas atendidas", "Visits")} value={format.number(current.seen.length)}>
          <Delta value={growth(current.seen.length, previous.seen.length)} />
        </Stat>
        <Stat label={t("Ocupación", "Occupancy")} value={`${Math.round(current.occupancy)}%`}>
          <Delta value={current.occupancy - previous.occupancy} unit={t(" pts", " pts")} />
        </Stat>
        <Stat label={t("Inasistencia", "No-show rate")} value={`${Math.round(current.missRate)}%`}>
          <Delta value={current.missRate - previous.missRate} unit={t(" pts", " pts")} goodWhenDown />
        </Stat>
      </div>

      <Card className="mb-4" title={period === 91 ? t("Ingresos por semana", "Income per week") : t("Ingresos por día", "Income per day")}>
        <TrendChart
          title={t("Ingresos", "Income")}
          height={270}
          labels={buckets.map((bucket) => shortDate(bucket.from))}
          format={format.money}
          series={[
            { name: t("Este período", "This period"), color: "var(--c1)", values: buckets.map((b) => b.now), area: true },
            { name: t("Período anterior", "Previous period"), color: "var(--c-muted)", values: buckets.map((b) => b.before) },
          ]}
        />
        <details className="mt-3 text-sm">
          <summary className="w-fit text-ui-soft hover:text-ui-ink">{t("Ver como tabla", "View as table")}</summary>
          <div className="mt-2 max-h-64 overflow-y-auto">
            <table className="w-full">
              <thead className="text-left text-ui-soft">
                <tr>
                  <th className="py-1.5 font-medium">{t("Desde", "From")}</th>
                  <th className="py-1.5 text-right font-medium">{t("Este período", "This period")}</th>
                  <th className="py-1.5 text-right font-medium">{t("Anterior", "Previous")}</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {buckets.map((bucket) => (
                  <tr key={bucket.from} className="border-t border-ui-line">
                    <td className="py-1.5">{shortDate(bucket.from)}</td>
                    <td className="py-1.5 text-right">{format.money(bucket.now)}</td>
                    <td className="py-1.5 text-right">{format.money(bucket.before)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Card title={t("Qué servicios traen los ingresos", "Which services bring the income")}>
          <BarRows
            rows={byService.map(({ service, count, income }) => ({
              label: service.name[language],
              value: income,
              text: format.money(income),
              detail: `${count} ${t("visitas", "visits")}`,
              color: doctorById(service.doctorId).color,
            }))}
          />
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ui-soft">
            {byDoctor.map(({ doctor }) => (
              <li key={doctor.id} className="flex items-center gap-2">
                <span className="size-2.5 rounded-sm" style={{ background: doctor.color }} />
                {doctor.specialty[language]}
              </li>
            ))}
          </ul>
        </Card>
        <div className="min-w-0 space-y-4">
        <Card
          title={t("Horas más ocupadas", "Busiest hours")}
          note={t("Parte de la agenda que se llenó en cada hora", "Share of the schedule filled at each hour")}
        >
          <Heatmap
            title={t("Ocupación por día y hora", "Occupancy by day and hour")}
            rows={[1, 2, 3, 4, 5, 6].map((dayOfWeek) =>
              format.day(-7 + ((dayOfWeek - weekday(-7) + 7) % 7), { weekday: "short" })
            )}
            columns={hours.map((hour) => String(((hour / 60 + 11) % 12) + 1) + (hour < 720 ? "a" : "p"))}
            values={heat}
          />
        </Card>
          <Card title={t("Por profesional", "By doctor")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[440px] text-sm">
                <thead className="text-left text-ui-soft">
                  <tr className="border-b border-ui-line">
                    <th className="py-2 font-medium">{t("Profesional", "Doctor")}</th>
                    <th className="py-2 text-right font-medium">{t("Visitas", "Visits")}</th>
                    <th className="py-2 text-right font-medium">{t("No asistieron", "No-shows")}</th>
                    <th className="py-2 text-right font-medium">{t("Promedio", "Average")}</th>
                    <th className="py-2 text-right font-medium">{t("Ingresos", "Income")}</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {byDoctor.map(({ doctor, seen, missed, income, average }) => (
                    <tr key={doctor.id} className="border-b border-ui-line last:border-0">
                      <td className="py-3">
                        <span className="flex items-center gap-2.5 font-medium">
                          <span className="size-2.5 rounded-full" style={{ background: doctor.color }} />
                          {doctor.name}
                        </span>
                      </td>
                      <td className="py-3 text-right">{seen}</td>
                      <td className="py-3 text-right">{missed}</td>
                      <td className="py-3 text-right">{format.money(average)}</td>
                      <td className="py-3 text-right font-semibold">{format.money(income)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
