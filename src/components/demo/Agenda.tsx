import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { clsx } from "clsx";
import { CalendarPlus, ChevronLeft, ChevronRight, Globe, Plus } from "lucide-react";
import {
  CLOSES,
  FUTURE_DAYS,
  HISTORY_DAYS,
  OPENS,
  balanceOf,
  closingTime,
  doctorById,
  doctors,
  isClosed,
  isFree,
  serviceById,
  weekday,
  type Appointment,
} from "./data";
import { useDemo } from "./DemoContext";
import { Button, Card, PageHeader, Segmented, StatusChip, statusColor } from "./ui";

/** Height of half an hour in the grid. */
const ROW = 46;
const SLOTS = Array.from({ length: (CLOSES - OPENS) / 30 }, (_, i) => OPENS + i * 30);

interface Column {
  key: string;
  day: number;
  doctorId: string;
}

interface Drag {
  item: Appointment;
  /** Where inside the card the pointer grabbed it, in minutes. */
  grab: number;
  originX: number;
  originY: number;
  moved: boolean;
  column: number;
  start: number;
  valid: boolean;
}

export function Agenda() {
  const { t, format, setOverlay } = useDemo();
  const [mode, setMode] = useState<"day" | "week">("day");
  const [day, setDay] = useState(0);
  const [doctorId, setDoctorId] = useState("gen");
  const monday = day - ((weekday(day) + 6) % 7);
  const weekDays = [0, 1, 2, 3, 4, 5].map((offset) => monday + offset);
  const clamp = (value: number) => Math.min(FUTURE_DAYS, Math.max(-HISTORY_DAYS, value));
  const step = mode === "week" ? 7 : 1;
  const shift = (direction: number) => {
    let next = day + direction * step;
    if (mode === "day" && isClosed(next)) next += direction;
    setDay(clamp(next));
  };

  const columns: Column[] =
    mode === "day"
      ? doctors.map((doctor) => ({ key: doctor.id, day, doctorId: doctor.id }))
      : weekDays.map((item) => ({ key: String(item), day: item, doctorId }));

  const range = (options: Intl.DateTimeFormatOptions) =>
    `${format.day(weekDays[0], options)} – ${format.day(weekDays[5], options)}`;

  return (
    <>
      <PageHeader
        title={
          mode === "day"
            ? format.day(day, { weekday: "long", day: "numeric", month: "long" })
            : range({ day: "numeric", month: "short" })
        }
      >
        <div className="flex items-center">
          <Button kind="ghost" className="px-2" onClick={() => shift(-1)} label={t("Anterior", "Previous")}>
            <ChevronLeft size={18} />
          </Button>
          <Button onClick={() => setDay(0)} disabled={day === 0}>
            {t("Hoy", "Today")}
          </Button>
          <Button kind="ghost" className="px-2" onClick={() => shift(1)} label={t("Siguiente", "Next")}>
            <ChevronRight size={18} />
          </Button>
        </div>
        <Segmented
          className="max-md:hidden"
          label={t("Vista", "View")}
          value={mode}
          onChange={setMode}
          options={[
            { value: "day", label: t("Día", "Day") },
            { value: "week", label: t("Semana", "Week") },
          ]}
        />
        <Button
          kind="main"
          onClick={() => setOverlay({ kind: "booking", draft: { day: Math.max(0, day), doctorId: mode === "week" ? doctorId : undefined } })}
        >
          <CalendarPlus size={16} />
          {t("Nueva cita", "New appointment")}
        </Button>
      </PageHeader>

      {mode === "week" && (
        <Segmented
          className="mb-4 max-md:hidden"
          label={t("Profesional", "Doctor")}
          value={doctorId}
          onChange={setDoctorId}
          options={doctors.map((doctor) => ({
            value: doctor.id,
            label: (
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full" style={{ background: doctor.color }} />
                {doctor.name}
              </span>
            ),
          }))}
        />
      )}

      <div className="hidden md:block">
        <Grid columns={columns} mode={mode} onPickDay={(value) => { setDay(value); setMode("day"); }} />
        <p className="mt-3 text-sm text-ui-soft">
          {t(
            "Arrastra una cita para cambiarla de hora, o haz clic en un espacio libre para crear una.",
            "Drag an appointment to reschedule it, or click a free slot to create one."
          )}
        </p>
      </div>
      <div className="md:hidden">
        <DayList day={day} setDay={(value) => setDay(clamp(value))} />
      </div>
    </>
  );
}

function Grid({
  columns,
  mode,
  onPickDay,
}: {
  columns: Column[];
  mode: "day" | "week";
  onPickDay: (day: number) => void;
}) {
  const { t, format, clinic, now, language, move, setOverlay } = useDemo();
  const body = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const top = (minutes: number) => ((minutes - OPENS) / 30) * ROW;

  const begin = (event: PointerEvent, item: Appointment, column: number) => {
    const canMove = item.status === "pending" || item.status === "confirmed";
    if (event.button !== 0 || event.pointerType === "touch" || !canMove) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = event.currentTarget.getBoundingClientRect();
    setDrag({
      item,
      grab: ((event.clientY - box.top) / ROW) * 30,
      originX: event.clientX,
      originY: event.clientY,
      moved: false,
      column,
      start: item.start,
      valid: true,
    });
  };

  const track = (event: PointerEvent) => {
    if (!drag || !body.current) return;
    const distance = Math.hypot(event.clientX - drag.originX, event.clientY - drag.originY);
    if (!drag.moved && distance < 5) return;
    const box = body.current.getBoundingClientRect();
    const column = Math.min(
      columns.length - 1,
      Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * columns.length))
    );
    const minutes = OPENS + ((event.clientY - box.top) / ROW) * 30 - drag.grab;
    const start = Math.min(
      CLOSES - drag.item.minutes,
      Math.max(OPENS, Math.round(minutes / 30) * 30)
    );
    const target = columns[column];
    const inPast = target.day < 0 || (target.day === 0 && start < now);
    const isSame = target.day === drag.item.day && start === drag.item.start;
    const valid =
      target.doctorId === drag.item.doctorId &&
      (isSame ||
        (!inPast &&
          isFree(clinic, drag.item.doctorId, target.day, start, drag.item.minutes, drag.item.id)));
    setDrag({ ...drag, moved: true, column, start, valid });
  };

  const drop = () => {
    if (!drag) return;
    if (!drag.moved) setOverlay({ kind: "appointment", id: drag.item.id });
    else if (drag.valid) move(drag.item.id, columns[drag.column].day, drag.start);
    setDrag(null);
  };

  return (
    <div className="demo-card overflow-hidden" key={columns[0].key + columns[0].day}>
      <div className="flex border-b border-ui-line">
        <span className="w-16 shrink-0" />
        {columns.map((column) => {
          const doctor = doctorById(column.doctorId);
          const count = clinic.appointments.filter(
            (item) => item.day === column.day && item.doctorId === column.doctorId && item.status !== "cancelled"
          ).length;
          return mode === "day" ? (
            <div key={column.key} className="min-w-0 flex-1 border-l border-ui-line px-3 py-3">
              <p className="flex items-center gap-2 font-medium">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: doctor.color }} />
                <span className="truncate">{doctor.name}</span>
              </p>
              <p className="truncate pl-[18px] text-sm text-ui-soft">
                {doctor.specialty[language]}, {count} {t("citas", "appts")}
              </p>
            </div>
          ) : (
            <button
              key={column.key}
              type="button"
              onClick={() => onPickDay(column.day)}
              className="min-w-0 flex-1 border-l border-ui-line py-2.5 text-center hover:bg-ui-sunken"
            >
              <span className="block text-xs capitalize text-ui-soft">
                {format.day(column.day, { weekday: "short" })}
              </span>
              <span
                className={clsx(
                  "mx-auto mt-0.5 flex size-8 items-center justify-center rounded-full text-base font-semibold",
                  column.day === 0 && "bg-ui-accent text-white"
                )}
              >
                {format.day(column.day, { day: "numeric" })}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex">
        <div className="relative w-16 shrink-0" style={{ height: SLOTS.length * ROW }}>
          {SLOTS.filter((slot) => slot % 60 === 0).map((slot) => (
            <span
              key={slot}
              className="absolute right-2 text-xs tabular-nums text-ui-soft"
              style={{ top: top(slot) + 4 }}
            >
              {format.time(slot).replace(":00", "")}
            </span>
          ))}
          {columns.some((column) => column.day === 0) && (
            <span
              className="absolute right-0 z-10 -translate-y-1/2 rounded-l-md bg-ui-danger px-1.5 py-0.5 text-xs font-medium tabular-nums text-ui-card"
              style={{ top: top(now) + 1 }}
            >
              {format.shortTime(now)}
            </span>
          )}
        </div>
        <div ref={body} className={clsx("relative flex flex-1", drag?.moved && "cursor-grabbing select-none")}>
          {columns.map((column, index) => {
            const closes = isClosed(column.day) ? OPENS : closingTime(column.day);
            const items = clinic.appointments.filter(
              (item) => item.day === column.day && item.doctorId === column.doctorId && item.status !== "cancelled"
            );
            return (
              <div key={column.key} className="relative min-w-0 flex-1 border-l border-ui-line">
                {SLOTS.map((slot) => {
                  const isOpen =
                    slot < closes && (column.day > 0 || (column.day === 0 && slot >= now));
                  return isOpen ? (
                    <button
                      key={slot}
                      type="button"
                      tabIndex={-1}
                      aria-label={`${t("Nueva cita", "New appointment")} ${format.time(slot)}`}
                      onClick={() =>
                        setOverlay({
                          kind: "booking",
                          draft: { day: column.day, start: slot, doctorId: column.doctorId },
                        })
                      }
                      className={clsx(
                        "group flex w-full items-center justify-center gap-1 border-b border-ui-line text-xs font-medium text-ui-accent-ink hover:bg-ui-tint",
                        slot % 60 === 0 && "border-b-transparent"
                      )}
                      style={{ height: ROW }}
                    >
                      <span className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                        <Plus size={14} /> {format.time(slot)}
                      </span>
                    </button>
                  ) : (
                    <div
                      key={slot}
                      className={clsx(
                        "border-b border-ui-line",
                        slot % 60 === 0 && "border-b-transparent",
                        slot >= closes && "demo-closed"
                      )}
                      style={{ height: ROW }}
                    />
                  );
                })}

                {items.map((item) => {
                  const patient = clinic.patients[item.patientId - 1];
                  const isOver = item.status === "done" || item.status === "noshow";
                  const isDragged = drag?.moved && drag.item.id === item.id;
                  const canMove = item.status === "pending" || item.status === "confirmed";
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onPointerDown={(event) => begin(event, item, index)}
                      onPointerMove={track}
                      onPointerUp={drop}
                      onPointerCancel={() => setDrag(null)}
                      onClick={(event) => {
                        // Pointer clicks on movable cards are handled by drop().
                        if (!canMove || event.detail === 0) {
                          setOverlay({ kind: "appointment", id: item.id });
                        }
                      }}
                      style={
                        {
                          "--doc": doctorById(item.doctorId).color,
                          top: top(item.start) + 1,
                          height: (item.minutes / 30) * ROW - 3,
                        } as CSSProperties
                      }
                      className={clsx(
                        "demo-appt absolute inset-x-1 z-10 flex flex-col items-stretch justify-start overflow-hidden rounded-lg px-2 py-1 text-left transition-[background-color,opacity]",
                        canMove && "cursor-grab active:cursor-grabbing",
                        isOver && "opacity-60",
                        isDragged && "opacity-30"
                      )}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="size-2 shrink-0 rounded-full" style={{ background: statusColor(item.status) }} />
                        <span className={clsx("truncate text-[13px] font-medium", item.status === "noshow" && "line-through")}>
                          {patient.name}
                        </span>
                        {item.online && mode === "day" && (
                          <Globe size={12} className="ml-auto shrink-0 text-ui-soft" aria-label={t("Reservó en línea", "Booked online")} />
                        )}
                      </span>
                      <span className="block truncate text-xs text-ui-soft">
                        {format.time(item.start)}
                        {mode === "day" && `, ${serviceById(item.serviceId).name[language]}`}
                      </span>
                      {item.minutes > 30 && mode === "day" && (
                        <span className="mt-1.5">
                          <StatusChip status={item.status} />
                        </span>
                      )}
                    </button>
                  );
                })}

                {drag?.moved && drag.column === index && (
                  <div
                    className={clsx(
                      "pointer-events-none absolute inset-x-1 z-20 rounded-lg border-2 px-2 py-1 text-[13px] shadow-xl",
                      drag.valid
                        ? "border-ui-accent bg-ui-card"
                        : "border-dashed border-ui-danger bg-ui-card text-ui-danger"
                    )}
                    style={{ top: top(drag.start) + 1, height: (drag.item.minutes / 30) * ROW - 3 }}
                  >
                    <span className="block truncate font-medium">
                      {clinic.patients[drag.item.patientId - 1].name}
                    </span>
                    <span className="block truncate text-xs">
                      {drag.valid
                        ? format.time(drag.start)
                        : column.doctorId !== drag.item.doctorId
                          ? t("Otra especialidad", "Different specialty")
                          : t("No disponible", "Not available")}
                    </span>
                  </div>
                )}

                {column.day === 0 && (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-[5] h-0.5 bg-ui-danger"
                    style={{ top: top(now) }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Phone version of the schedule. */
function DayList({ day, setDay }: { day: number; setDay: (day: number) => void }) {
  const { t, format, clinic, now, language, setOverlay } = useDemo();
  const [doctorId, setDoctorId] = useState("all");
  const items = clinic.appointments
    .filter(
      (item) =>
        item.day === day &&
        item.status !== "cancelled" &&
        (doctorId === "all" || item.doctorId === doctorId)
    )
    .sort((a, b) => a.start - b.start);
  const nextIndex = day === 0 ? items.findIndex((item) => item.start > now) : -1;

  return (
    <>
      <div className="mb-3 grid grid-cols-7 gap-1">
        {[-3, -2, -1, 0, 1, 2, 3].map((offset) => {
          const value = day + offset;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={offset === 0}
              onClick={() => setDay(value)}
              className={clsx(
                "rounded-xl py-2",
                offset === 0 ? "bg-ui-accent text-white" : value === 0 && "text-ui-accent-ink",
                isClosed(value) && offset !== 0 && "opacity-45"
              )}
            >
              <span className="block text-[11px] capitalize">{format.day(value, { weekday: "short" })}</span>
              <span className="block font-semibold">{format.day(value, { day: "numeric" })}</span>
            </button>
          );
        })}
      </div>
      <Segmented
        className="mb-3 flex w-full"
        label={t("Profesional", "Doctor")}
        value={doctorId}
        onChange={setDoctorId}
        options={[
          { value: "all", label: t("Todos", "All") },
          ...doctors.map((doctor) => ({ value: doctor.id, label: doctor.name.split(" ")[1] })),
        ]}
      />
      <Card className="!p-0">
        {items.length === 0 ? (
          <p className="p-8 text-center text-ui-soft">
            {isClosed(day) ? t("El consultorio está cerrado.", "The clinic is closed.") : t("No hay citas este día.", "No appointments on this day.")}
          </p>
        ) : (
          <ul>
            {items.map((item, index) => (
              <li key={item.id} className="border-b border-ui-line last:border-0">
                {index === nextIndex && (
                  <p className="flex items-center gap-2 px-4 pt-2 text-xs font-medium text-ui-danger">
                    <span className="size-2 rounded-full bg-ui-danger" />
                    {format.time(now)}
                    <span className="h-px flex-1 bg-ui-danger" />
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setOverlay({ kind: "appointment", id: item.id })}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left"
                >
                  <span className="h-11 w-1 shrink-0 rounded" style={{ background: doctorById(item.doctorId).color }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{clinic.patients[item.patientId - 1].name}</span>
                    <span className="block truncate text-sm text-ui-soft">
                      {format.time(item.start)}, {serviceById(item.serviceId).name[language]}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <StatusChip status={item.status} />
                    {balanceOf(item) > 0 && (
                      <span className="text-xs text-ui-soft">
                        {t("Debe", "Owes")} {format.money(balanceOf(item))}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
