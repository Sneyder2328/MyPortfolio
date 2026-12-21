/** Invented data for the clinic demo. Days are offsets from today, times are minutes. */

export type Status =
  | "pending"
  | "confirmed"
  | "waiting"
  | "inroom"
  | "done"
  | "noshow"
  | "cancelled";
export type Method = "mobile" | "transfer" | "cash" | "card";
export type Translate = (es: string, en: string) => string;
type Bilingual = { es: string; en: string };

export interface Doctor {
  id: string;
  name: string;
  specialty: Bilingual;
  color: string;
}

export interface Service {
  id: string;
  doctorId: string;
  name: Bilingual;
  price: number;
  minutes: number;
}

export interface Patient {
  id: number;
  name: string;
  sex: "f" | "m";
  age: number;
  phone: string;
  blood: string;
  allergy?: Allergy;
  condition?: Condition;
}

export interface Appointment {
  id: number;
  day: number;
  start: number;
  minutes: number;
  patientId: number;
  doctorId: string;
  serviceId: string;
  status: Status;
  price: number;
  paid: number;
  /** When the patient reached the waiting room. */
  arrived?: number;
  online?: boolean;
}

export interface Payment {
  id: number;
  appointmentId: number;
  day: number;
  minute: number;
  amount: number;
  method: Method;
}

export interface Message {
  id: number;
  from: "clinic" | "patient";
  text: string;
  day: number;
  minute: number;
}

export interface Activity {
  id: number;
  kind: "confirm" | "arrive" | "pay" | "book" | "move" | "message" | "done";
  text: string;
  minute: number;
}

export interface Prescription {
  drug: string;
  dose: string;
  days: string;
}

export interface Note {
  systolic: string;
  diastolic: string;
  weight: string;
  pulse: string;
  notes: string;
  diagnosis: string[];
  prescriptions: Prescription[];
}

export interface Clinic {
  patients: Patient[];
  appointments: Appointment[];
  payments: Payment[];
  threads: Record<number, Message[]>;
  unread: number[];
  activity: Activity[];
  notes: Record<number, Note>;
}

export const OPENS = 8 * 60;
export const CLOSES = 17 * 60;
const SATURDAY_CLOSES = 13 * 60;
export const HISTORY_DAYS = 182;
export const FUTURE_DAYS = 24;
/** The demo always starts mid-morning, so there is something going on. */
export const CLOCK_START = 10 * 60 + 20;
/** Example rate, only used to show amounts in bolívares. */
export const EXAMPLE_RATE = 400;

export const doctors: Doctor[] = [
  { id: "gen", name: "Dra. Elena Márquez", specialty: { es: "Medicina general", en: "General medicine" }, color: "var(--c1)" },
  { id: "car", name: "Dr. Andrés Villalba", specialty: { es: "Cardiología", en: "Cardiology" }, color: "var(--c2)" },
  { id: "nut", name: "Dra. Sofía Luján", specialty: { es: "Nutrición", en: "Nutrition" }, color: "var(--c3)" },
];

export const services: Service[] = [
  { id: "consult", doctorId: "gen", name: { es: "Consulta general", en: "General visit" }, price: 30, minutes: 30 },
  { id: "control", doctorId: "gen", name: { es: "Control", en: "Follow-up" }, price: 20, minutes: 30 },
  { id: "checkup", doctorId: "gen", name: { es: "Chequeo completo", en: "Full check-up" }, price: 80, minutes: 60 },
  { id: "cardio", doctorId: "car", name: { es: "Consulta cardiológica", en: "Cardiology visit" }, price: 50, minutes: 30 },
  { id: "ecg", doctorId: "car", name: { es: "Electrocardiograma", en: "ECG" }, price: 40, minutes: 30 },
  { id: "echo", doctorId: "car", name: { es: "Ecocardiograma", en: "Echocardiogram" }, price: 90, minutes: 60 },
  { id: "nutri", doctorId: "nut", name: { es: "Evaluación nutricional", en: "Nutrition assessment" }, price: 45, minutes: 60 },
  { id: "nutricontrol", doctorId: "nut", name: { es: "Control nutricional", en: "Nutrition follow-up" }, price: 25, minutes: 30 },
  { id: "plan", doctorId: "nut", name: { es: "Plan de alimentación", en: "Meal plan" }, price: 35, minutes: 30 },
];

export const serviceById = (id: string) => services.find((s) => s.id === id)!;
export const doctorById = (id: string) => doctors.find((d) => d.id === id)!;

export const allergies = {
  penicillin: { es: "Penicilina", en: "Penicillin" },
  nsaid: { es: "Antiinflamatorios (AINE)", en: "NSAIDs" },
  latex: { es: "Látex", en: "Latex" },
} as const;
export type Allergy = keyof typeof allergies;

export const conditions = {
  hypertension: { es: "Hipertensión", en: "Hypertension" },
  diabetes: { es: "Diabetes tipo 2", en: "Type 2 diabetes" },
  asthma: { es: "Asma", en: "Asthma" },
  thyroid: { es: "Hipotiroidismo", en: "Hypothyroidism" },
} as const;
export type Condition = keyof typeof conditions;

const WOMEN = ["María", "Andrea", "Carmen", "Valentina", "Gabriela", "Isabel", "Daniela", "Patricia", "Rosa", "Luisa", "Mariana", "Adriana", "Beatriz", "Camila", "Verónica"];
const MEN = ["José", "Luis", "Daniel", "Pedro", "Rafael", "Miguel", "Carlos", "Alejandro", "Jesús", "Manuel", "Francisco", "Ricardo", "Tomás", "Héctor", "Samuel"];
const SURNAMES = ["Fernández", "Colmenares", "Pérez", "Rivas", "Suárez", "Mendoza", "Rojas", "Castillo", "Torres", "Méndez", "Navarro", "Peña", "Guerrero", "Salazar", "Blanco", "Herrera", "Medina", "Silva", "Ortega", "Paredes", "Quintero", "Moreno"];
const FEATURED = ["María Fernández", "José Colmenares", "Andrea Pérez", "Luis Rivas", "Carmen Suárez", "Daniel Mendoza", "Valentina Rojas", "Pedro Castillo", "Gabriela Torres", "Rafael Méndez", "Isabel Navarro", "Miguel Peña"];

/** Small seeded generator, so every visitor sees the same clinic. */
function createRandom(seed: number) {
  let value = seed;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function dateOf(day: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + day);
  return date;
}

export const weekday = (day: number) => dateOf(day).getDay();
/** Closed on Sundays, except today: the demo must work every day. */
export const isClosed = (day: number) => day !== 0 && weekday(day) === 0;
export const closingTime = (day: number) =>
  day !== 0 && weekday(day) === 6 ? SATURDAY_CLOSES : CLOSES;

export function nextOpenDay(day: number) {
  let next = day + 1;
  while (isClosed(next)) next++;
  return next;
}

const METHODS: Method[] = ["mobile", "mobile", "mobile", "transfer", "transfer", "cash", "card"];
/** How busy each hour (from 8:00) and weekday (from Sunday) tends to be. */
const HOUR_DEMAND = [0.75, 1, 1.15, 1.05, 0.6, 0.55, 0.85, 1, 0.8];
const WEEKDAY_DEMAND = [1, 1.15, 1.05, 0.95, 0.9, 0.8, 0.85];

export function createClinic(t: Translate): Clinic {
  const random = createRandom(1917);
  const pick = <T,>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)];

  const everyone = [...WOMEN, ...MEN]
    .flatMap((first) => SURNAMES.map((last) => `${first} ${last}`))
    .filter((name) => !FEATURED.includes(name));
  for (let i = everyone.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [everyone[i], everyone[j]] = [everyone[j], everyone[i]];
  }

  const patients: Patient[] = [...FEATURED, ...everyone]
    .slice(0, 520)
    .map((name, index) => ({
      id: index + 1,
      name,
      sex: WOMEN.includes(name.split(" ")[0]) ? "f" : "m",
      age: 18 + Math.floor(random() * 60),
      phone: `0400-${100 + Math.floor(random() * 899)}-${1000 + index}`,
      blood: pick(["O+", "O+", "O+", "A+", "A+", "B+", "O-", "AB+"]),
      allergy:
        random() < 0.16 ? pick(["penicillin", "nsaid", "latex"] as const) : undefined,
      condition:
        random() < 0.34
          ? pick(["hypertension", "hypertension", "diabetes", "asthma", "thyroid"] as const)
          : undefined,
    }));
  Object.assign(patients[3], { age: 47, allergy: "penicillin", condition: "hypertension" });
  Object.assign(patients[4], { age: 58, allergy: undefined, condition: "hypertension" });

  const appointments: Appointment[] = [];
  const payments: Payment[] = [];
  let busyPatients = new Set<number>();

  const book = (
    day: number,
    start: number,
    patientId: number,
    serviceId: string,
    status: Status,
    arrived?: number
  ) => {
    const { doctorId, minutes, price } = serviceById(serviceId);
    const item: Appointment = {
      id: appointments.length + 1,
      day,
      start,
      minutes,
      patientId,
      doctorId,
      serviceId,
      status,
      price,
      paid: 0,
      arrived,
      online: random() < 0.3,
    };
    appointments.push(item);
    busyPatients.add(patientId);
    return item;
  };
  const pay = (item: Appointment, amount: number, method: Method) => {
    item.paid += amount;
    payments.push({
      id: payments.length + 1,
      appointmentId: item.id,
      day: item.day,
      minute: item.start + item.minutes,
      amount,
      method,
    });
  };
  const anyPatient = () => {
    let id: number;
    // The first patients come more often, like the regulars of a real clinic.
    do id = 1 + Math.floor(random() ** 1.15 * patients.length);
    while (busyPatients.has(id));
    return id;
  };

  const fillDay = (day: number, load: number, settle: (item: Appointment) => void) => {
    busyPatients = new Set();
    const closes = closingTime(day);
    for (const doctor of doctors) {
      const offered = services.filter((s) => s.doctorId === doctor.id);
      let start = OPENS;
      while (start < closes) {
        const chance =
          load *
          HOUR_DEMAND[Math.floor((start - OPENS) / 60)] *
          WEEKDAY_DEMAND[weekday(day)];
        const service = pick(offered);
        if (random() < chance && start + service.minutes <= closes) {
          settle(book(day, start, anyPatient(), service.id, "done"));
          start += service.minutes;
        } else {
          start += 30;
        }
      }
    }
  };

  for (let day = -HISTORY_DAYS; day < 0; day++) {
    if (isClosed(day)) continue;
    const progress = 1 + day / HISTORY_DAYS;
    fillDay(day, 0.42 + 0.22 * progress, (item) => {
      if (random() < 0.13 - 0.05 * progress) {
        item.status = "noshow";
        return;
      }
      const luck = random();
      if (day > -50 && luck < 0.025) return;
      const isPartial = day > -50 && luck < 0.04;
      pay(item, isPartial ? Math.round(item.price / 2) : item.price, pick(METHODS));
    });
  }

  busyPatients = new Set();
  pay(book(0, 480, 1, "control", "done"), 20, "mobile");
  pay(book(0, 510, 2, "consult", "done"), 10, "cash");
  book(0, 540, 3, "checkup", "done");
  book(0, 600, 4, "consult", "inroom", 588);
  book(0, 630, 5, "control", "waiting", 608);
  book(0, 660, 6, "consult", "confirmed");
  book(0, 780, 7, "consult", "pending");
  book(0, 840, 8, "checkup", "confirmed");
  book(0, 930, 9, "control", "pending");
  pay(book(0, 480, 21, "ecg", "done"), 40, "card");
  pay(book(0, 510, 22, "echo", "done"), 90, "transfer");
  pay(book(0, 570, 23, "cardio", "done"), 50, "mobile");
  book(0, 600, 10, "ecg", "inroom", 591);
  book(0, 630, 24, "cardio", "waiting", 613);
  book(0, 690, 11, "cardio", "confirmed");
  book(0, 810, 25, "ecg", "pending");
  book(0, 840, 26, "echo", "confirmed");
  book(0, 960, 27, "cardio", "pending");
  book(0, 480, 28, "plan", "noshow");
  pay(book(0, 510, 29, "nutri", "done"), 45, "mobile");
  pay(book(0, 570, 30, "nutricontrol", "done"), 25, "cash");
  book(0, 600, 12, "nutricontrol", "inroom", 596);
  book(0, 660, 31, "nutri", "confirmed");
  book(0, 780, 32, "plan", "confirmed");
  book(0, 870, 33, "nutri", "pending");

  const tomorrow = nextOpenDay(0);
  for (let day = 1; day <= FUTURE_DAYS; day++) {
    if (isClosed(day)) continue;
    const isNext = day === tomorrow;
    fillDay(day, isNext ? 0.7 : 0.62 * (1 - day / 34), (item) => {
      item.status = random() < (isNext ? 0.45 : 0.25) ? "confirmed" : "pending";
    });
  }

  const say = (
    id: number,
    from: Message["from"],
    day: number,
    minute: number,
    text: string
  ): Message => ({ id, from, day, minute, text });

  return {
    patients,
    appointments,
    payments,
    threads: {
      3: [
        say(1, "clinic", 0, 603, t("Hola Andrea, gracias por tu visita. Tu saldo pendiente es de $80. Puedes pagar por pago móvil o Zelle.", "Hi Andrea, thanks for your visit. Your balance is $80. You can pay by mobile payment or bank transfer.")),
        say(2, "patient", 0, 611, t("Perfecto, ¿me pasas los datos del pago móvil?", "Great, can you send me the payment details?")),
      ],
      5: [
        say(3, "clinic", -1, 600, t("Hola Carmen, te recordamos tu cita: mañana a las 10:30 a. m. ¿Confirmas tu asistencia?", "Hi Carmen, a reminder of your appointment: tomorrow at 10:30 AM. Can you confirm?")),
        say(4, "patient", -1, 612, t("Sí, allí estaré. Gracias", "Yes, I'll be there. Thanks")),
        say(5, "patient", 0, 606, t("Ya estoy llegando 🙌", "I'm almost there 🙌")),
      ],
      8: [
        say(6, "clinic", -1, 600, t("Hola Pedro, te recordamos tu cita: mañana a las 2:00 p. m. ¿Confirmas tu asistencia?", "Hi Pedro, a reminder of your appointment: tomorrow at 2:00 PM. Can you confirm?")),
        say(7, "patient", -1, 745, t("Confirmado 👍", "Confirmed 👍")),
      ],
      11: [
        say(8, "patient", 0, 596, t("Buenos días, ¿tengo que ir en ayunas?", "Good morning, do I need to fast before the visit?")),
      ],
    },
    unread: [3, 11],
    activity: [
      { id: 1, kind: "arrive", minute: 613, text: t(`${patients[23].name} llegó a la sala de espera`, `${patients[23].name} arrived`) },
      { id: 2, kind: "message", minute: 611, text: t("Andrea Pérez escribió por WhatsApp", "Andrea Pérez sent a message") },
      { id: 3, kind: "pay", minute: 603, text: t(`${patients[29].name} pagó $25`, `${patients[29].name} paid $25`) },
    ],
    notes: {},
  };
}

export const firstName = (name: string) => name.split(" ")[0];
export const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

export const balanceOf = (item: Appointment) =>
  item.status === "done" ? item.price - item.paid : 0;

export function isFree(
  clinic: Clinic,
  doctorId: string,
  day: number,
  start: number,
  minutes: number,
  ignoreId?: number
) {
  if (isClosed(day) || start < OPENS || start + minutes > closingTime(day)) {
    return false;
  }
  return !clinic.appointments.some(
    (item) =>
      item.day === day &&
      item.doctorId === doctorId &&
      item.id !== ignoreId &&
      item.status !== "cancelled" &&
      start < item.start + item.minutes &&
      item.start < start + minutes
  );
}

export function freeSlots(
  clinic: Clinic,
  doctorId: string,
  day: number,
  minutes: number,
  now: number,
  ignoreId?: number
) {
  const slots: number[] = [];
  for (let start = OPENS; start < CLOSES; start += 30) {
    if (day === 0 && start < now) continue;
    if (isFree(clinic, doctorId, day, start, minutes, ignoreId)) slots.push(start);
  }
  return slots;
}

/** Vital signs recorded at each past visit, oldest first. */
export function vitalsOf(patient: Patient, visits: Appointment[]) {
  const random = createRandom(patient.id * 97);
  const isHigh = patient.condition === "hypertension";
  const baseline = (isHigh ? 146 : 114) + random() * 10;
  const weight = (patient.sex === "f" ? 60 : 74) + random() * 18;
  const past = visits
    .filter((visit) => visit.status === "done")
    .sort((a, b) => a.day - b.day);
  return past.map((visit, index) => {
    const progress = past.length > 1 ? index / (past.length - 1) : 1;
    const systolic = Math.round(
      baseline - (isHigh ? 16 * progress : 0) + random() * 8 - 4
    );
    return {
      day: visit.day,
      systolic,
      diastolic: Math.round(systolic * 0.62 + random() * 5),
      weight: Math.round((weight - 3 * progress + random() * 1.2) * 10) / 10,
      pulse: Math.round(68 + random() * 14),
    };
  });
}
