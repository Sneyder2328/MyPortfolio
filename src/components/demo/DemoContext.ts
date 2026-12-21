import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Language } from "../../context/LanguageContext";
import {
  CLOCK_START,
  EXAMPLE_RATE,
  balanceOf,
  createClinic,
  dateOf,
  firstName,
  freeSlots,
  nextOpenDay,
  serviceById,
  type Activity,
  type Appointment,
  type Clinic,
  type Method,
  type Note,
  type Status,
  type Translate,
} from "./data";

export type View =
  | "home"
  | "agenda"
  | "patients"
  | "messages"
  | "billing"
  | "reports"
  | "consult";
const VIEWS: View[] = ["home", "agenda", "patients", "messages", "billing", "reports", "consult"];

export type TourStep = "remind" | "move" | "consult" | "pay" | "report";

export interface BookingDraft {
  day?: number;
  start?: number;
  doctorId?: string;
  patientId?: number;
}

export type Overlay =
  | { kind: "appointment"; id: number }
  | { kind: "booking"; draft: BookingDraft }
  | { kind: "payment"; id: number }
  | { kind: "palette" };

export interface PatientSummary {
  visits: Appointment[];
  seen: number;
  last?: Appointment;
  next?: Appointment;
  balance: number;
  total: number;
}

interface Toast {
  id: number;
  text: string;
  undo?: () => void;
}

const LOCALES = { es: "es-VE", en: "en-US" } as const;

function readRoute(): { view: View; id?: number } {
  const [view, id] = window.location.hash.replace(/^#\/?/, "").split("/");
  return VIEWS.includes(view as View)
    ? { view: view as View, id: id ? Number(id) : undefined }
    : { view: "home" };
}

function patch(clinic: Clinic, id: number, change: Partial<Appointment>): Clinic {
  return {
    ...clinic,
    appointments: clinic.appointments.map((item) =>
      item.id === id ? { ...item, ...change } : item
    ),
  };
}

let nextId = 100_000;

/** State and actions of the demo. Everything lives in memory. */
export function useClinicStore(language: Language) {
  const t: Translate = useCallback((es, en) => (language === "es" ? es : en), [language]);
  const [clinic, setClinic] = useState(() => createClinic(t));
  const latest = useRef(clinic);
  const [route, setRoute] = useState(readRoute);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [tour, setTour] = useState<TourStep[]>([]);
  const [typing, setTyping] = useState<number[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const now = CLOCK_START + elapsed;
  const nowRef = useRef(now);

  useEffect(() => {
    latest.current = clinic;
    nowRef.current = now;
  }, [clinic, now]);

  const format = useMemo(() => {
    const locale = LOCALES[language];
    const number = new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
      useGrouping: "always",
    });
    const clock = new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    const time = (minutes: number) =>
      clock
        .format(new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60))
        .replace(/\s/g, "\u00a0");
    return {
      time,
      /** Without "a. m." or "PM", for tight spaces. */
      shortTime: (minutes: number) => time(minutes).split("\u00a0")[0],
      number: (value: number) => number.format(value),
      money: (value: number) => `$${number.format(value)}`,
      bolivars: (value: number) => `Bs. ${number.format(value * EXAMPLE_RATE)}`,
      day: (day: number, options: Intl.DateTimeFormatOptions) =>
        new Intl.DateTimeFormat(locale, options).format(dateOf(day)),
    };
  }, [language]);

  /** "hoy", "mañana" or the full date, to be used inside a sentence. */
  const sayDay = useCallback(
    (day: number) =>
      day === 0
        ? t("hoy", "today")
        : day === 1
          ? t("mañana", "tomorrow")
          : t("el ", "on ") +
            format
              .day(day, { weekday: "long", day: "numeric", month: "long" })
              .replace(",", ""),
    [format, t]
  );

  const summaries = useMemo(() => {
    const map = new Map<number, PatientSummary>();
    for (const patient of clinic.patients) {
      map.set(patient.id, { visits: [], seen: 0, balance: 0, total: 0 });
    }
    for (const item of clinic.appointments) {
      const summary = map.get(item.patientId)!;
      summary.visits.push(item);
      summary.balance += balanceOf(item);
      summary.total += item.paid;
      if (item.status === "done") {
        summary.seen++;
        if (!summary.last || item.day > summary.last.day) summary.last = item;
      }
      if (
        (item.status === "pending" || item.status === "confirmed") &&
        item.day >= 0 &&
        (!summary.next ||
          item.day * 1440 + item.start < summary.next.day * 1440 + summary.next.start)
      ) {
        summary.next = item;
      }
    }
    return map;
  }, [clinic.patients, clinic.appointments]);

  const go = useCallback((view: View, id?: number) => {
    window.location.hash = `/${view}${id ? `/${id}` : ""}`;
  }, []);

  useEffect(() => {
    const onChange = () => {
      setRoute(readRoute());
      setOverlay(null);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.undo ? 6000 : 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((text: string, undo?: () => void) => {
    setToast({ id: nextId++, text, undo });
  }, []);

  /** For things that happen on their own: they never hide an undo button. */
  const announce = useCallback((text: string) => {
    setToast((current) => (current?.undo ? current : { id: nextId++, text }));
  }, []);

  const mark = useCallback((step: TourStep) => {
    setTour((steps) => (steps.includes(step) ? steps : [...steps, step]));
  }, []);

  const later = useCallback((delay: number, run: () => void) => {
    timers.current.push(setTimeout(run, delay));
  }, []);

  const log = useCallback((kind: Activity["kind"], text: string) => {
    setClinic((state) => ({
      ...state,
      activity: [
        { id: nextId++, kind, text, minute: nowRef.current },
        ...state.activity,
      ].slice(0, 30),
    }));
  }, []);

  const post = useCallback(
    (patientId: number, from: "clinic" | "patient", text: string, isRoutine = false) => {
      setClinic((state) => ({
        ...state,
        threads: {
          ...state.threads,
          [patientId]: [
            ...(state.threads[patientId] ?? []),
            { id: nextId++, from, text, day: 0, minute: nowRef.current },
          ],
        },
        unread:
          from === "patient" && !isRoutine && !state.unread.includes(patientId)
            ? [...state.unread, patientId]
            : state.unread,
      }));
    },
    []
  );

  const nameOf = useCallback(
    (patientId: number) =>
      latest.current.patients.find((patient) => patient.id === patientId)!.name,
    []
  );

  const find = useCallback(
    (id: number) => latest.current.appointments.find((item) => item.id === id)!,
    []
  );

  /** The patient "writes" for a moment and then answers. */
  const reply = useCallback(
    (patientId: number, delay: number, text: string, after?: () => void) => {
      later(delay * 0.35, () => setTyping((ids) => [...ids, patientId]));
      later(delay, () => {
        setTyping((ids) => ids.filter((id) => id !== patientId));
        // Answers that confirm on their own need nobody to read them.
        post(patientId, "patient", text, after !== undefined);
        after?.();
      });
    },
    [later, post]
  );

  const confirmByMessage = useCallback(
    (id: number) => {
      const item = find(id);
      if (item.status !== "pending") return;
      setClinic((state) => patch(state, id, { status: "confirmed" }));
      const name = nameOf(item.patientId);
      log("confirm", t(`${name} confirmó su cita`, `${name} confirmed the appointment`));
    },
    [find, log, nameOf, t]
  );

  const remind = useCallback(
    (ids: number[]) => {
      ids.forEach((id, index) => {
        const item = find(id);
        const name = firstName(nameOf(item.patientId));
        const when = `${sayDay(item.day)} ${t("a las", "at")} ${format.time(item.start)}`;
        post(
          item.patientId,
          "clinic",
          t(
            `Hola ${name}, te recordamos tu cita ${when} ¿Confirmas tu asistencia?`,
            `Hi ${name}, a reminder of your appointment ${when}. Can you confirm?`
          )
        );
        // In a bulk send, one patient asks to reschedule and one stays silent.
        if (ids.length > 3 && index === ids.length - 1) return;
        const delay = 1800 + index * 900;
        if (ids.length > 3 && index === 2) {
          reply(
            item.patientId,
            delay,
            t("No puedo a esa hora 😕 ¿tienen algo más tarde?", "I can't make it then 😕 anything later?")
          );
          return;
        }
        const answers = [
          t("Sí, confirmo. ¡Gracias!", "Yes, confirmed. Thanks!"),
          t("Confirmado 👍", "Confirmed 👍"),
          t("Allí estaré", "I'll be there"),
        ];
        reply(item.patientId, delay, answers[index % answers.length], () =>
          confirmByMessage(id)
        );
      });
      mark("remind");
    },
    [confirmByMessage, find, format, mark, nameOf, post, reply, sayDay, t]
  );

  const setStatus = useCallback(
    (id: number, status: Status) => {
      const { status: previous, arrived, patientId } = find(id);
      setClinic((state) =>
        patch(state, id, {
          status,
          arrived: status === "waiting" ? nowRef.current : arrived,
        })
      );
      const name = nameOf(patientId);
      const messages: Record<Status, string> = {
        pending: t(`Cita de ${name} por confirmar`, `${name} is unconfirmed`),
        confirmed: t(`Cita de ${name} confirmada`, `${name} is confirmed`),
        waiting: t(`${name} está en la sala de espera`, `${name} is in the waiting room`),
        inroom: t(`${name} pasó a consulta`, `${name} is with the doctor`),
        done: t(`${name} fue atendido`, `${name} was seen`).replace(
          "atendido",
          latest.current.patients.find((p) => p.id === patientId)!.sex === "f"
            ? "atendida"
            : "atendido"
        ),
        noshow: t(`${name} no asistió`, `${name} did not show up`),
        cancelled: t(`Cita de ${name} cancelada`, `${name}'s appointment was cancelled`),
      };
      if (status === "waiting") log("arrive", messages.waiting);
      notify(messages[status], () =>
        setClinic((state) => patch(state, id, { status: previous, arrived }))
      );
    },
    [find, log, nameOf, notify, t]
  );

  const move = useCallback(
    (id: number, day: number, start: number) => {
      const { day: oldDay, start: oldStart, patientId } = find(id);
      if (day === oldDay && start === oldStart) return;
      setClinic((state) => patch(state, id, { day, start }));
      const name = nameOf(patientId);
      const when = `${sayDay(day)} ${t("a las", "at")} ${format.time(start)}`;
      log("move", t(`Cita de ${name} movida para ${when}`, `${name} moved to ${when}`));
      notify(t(`${firstName(name)}: ${when}`, `${firstName(name)}: ${when}`), () =>
        setClinic((state) => patch(state, id, { day: oldDay, start: oldStart }))
      );
      mark("move");
    },
    [find, format, log, mark, nameOf, notify, sayDay, t]
  );

  const addPatient = useCallback((name: string) => {
    const id = latest.current.patients.length + 1;
    setClinic((state) => ({
      ...state,
      patients: [
        ...state.patients,
        { id, name, sex: "f", age: 30, phone: "0400-000-0000", blood: "O+" },
      ],
    }));
    return id;
  }, []);

  const book = useCallback(
    (
      draft: { day: number; start: number; patientId: number; serviceId: string },
      name: string,
      online = false
    ) => {
      const { doctorId, minutes, price } = serviceById(draft.serviceId);
      const id = nextId++;
      setClinic((state) => ({
        ...state,
        appointments: [
          ...state.appointments,
          { ...draft, id, doctorId, minutes, price, paid: 0, status: "pending", online },
        ],
      }));
      const when = `${sayDay(draft.day)} ${t("a las", "at")} ${format.time(draft.start)}`;
      log(
        "book",
        online
          ? t(`${name} reservó en línea ${when}`, `${name} booked online ${when}`)
          : t(`Cita nueva: ${name}, ${when}`, `New appointment: ${name}, ${when}`)
      );
      return id;
    },
    [format, log, sayDay, t]
  );

  const pay = useCallback(
    (id: number, lines: { method: Method; amount: number }[]) => {
      const item = find(id);
      const amount = lines.reduce((total, line) => total + line.amount, 0);
      setClinic((state) => ({
        ...patch(state, id, { paid: item.paid + amount }),
        payments: [
          ...state.payments,
          ...lines.map((line) => ({
            ...line,
            id: nextId++,
            appointmentId: id,
            day: 0,
            minute: nowRef.current,
          })),
        ],
      }));
      const name = nameOf(item.patientId);
      log("pay", t(`${name} pagó ${format.money(amount)}`, `${name} paid ${format.money(amount)}`));
      mark("pay");
    },
    [find, format, log, mark, nameOf, t]
  );

  const finishVisit = useCallback(
    (id: number, note: Note) => {
      setClinic((state) => ({
        ...patch(state, id, { status: "done" }),
        notes: { ...state.notes, [id]: note },
      }));
      const name = nameOf(find(id).patientId);
      log("done", t(`Consulta de ${name} finalizada`, `${name}'s visit is complete`));
      mark("consult");
    },
    [find, log, mark, nameOf, t]
  );

  const send = useCallback(
    (patientId: number, text: string, answer?: string) => {
      post(patientId, "clinic", text);
      if (answer) reply(patientId, 2600, answer);
    },
    [post, reply]
  );

  const markRead = useCallback((patientId: number) => {
    setClinic((state) =>
      state.unread.includes(patientId)
        ? { ...state, unread: state.unread.filter((id) => id !== patientId) }
        : state
    );
  }, []);

  const [run, setRun] = useState(0);
  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setClinic(createClinic(t));
    setTour([]);
    setTyping([]);
    setElapsed(0);
    setOverlay(null);
    setToast(null);
    setRun((value) => value + 1);
    go("home");
  }, [go, t]);

  // The clinic keeps moving on its own: a clock and three small events.
  useEffect(() => {
    const clock = setInterval(() => setElapsed((value) => value + 1), 60_000);
    const today = (patientId: number) =>
      latest.current.appointments.find(
        (item) => item.day === 0 && item.patientId === patientId
      )!.id;

    later(18_000, () => {
      const id = today(9);
      if (find(id).status !== "pending") return;
      post(9, "patient", t("Buenos días, confirmo mi cita de hoy", "Good morning, I confirm my appointment today"));
      confirmByMessage(id);
      announce(t("Gabriela Torres confirmó por WhatsApp", "Gabriela Torres confirmed by message"));
    });
    later(45_000, () => {
      const id = today(6);
      if (!["pending", "confirmed"].includes(find(id).status)) return;
      setClinic((state) => patch(state, id, { status: "waiting", arrived: nowRef.current }));
      const text = t("Daniel Mendoza está en la sala de espera", "Daniel Mendoza is in the waiting room");
      log("arrive", text);
      announce(text);
    });
    later(80_000, () => {
      const day = nextOpenDay(0);
      const [start] = freeSlots(latest.current, "nut", day, 30, 0);
      if (start === undefined) return;
      const name = nameOf(60);
      book({ day, start, patientId: 60, serviceId: "nutricontrol" }, name, true);
      announce(t(`${name} reservó en línea`, `${name} booked online`));
    });
    return () => {
      clearInterval(clock);
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
    // Every action above is stable for a given language.
  }, [run]);

  return {
    language, t, format, sayDay, clinic, now, summaries,
    route, go, overlay, setOverlay, toast, setToast, notify,
    tour, mark, typing,
    remind, setStatus, move, addPatient, book, pay, finishVisit, send, markRead, reset,
  };
}

export type ClinicStore = ReturnType<typeof useClinicStore>;

export const DemoContext = createContext<ClinicStore | null>(null);

export function useDemo() {
  const store = useContext(DemoContext);
  if (!store) throw new Error("useDemo must be used within ClinicDemo");
  return store;
}
