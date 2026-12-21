interface Localized {
  en: string;
  es: string;
}

interface Item {
  name: Localized;
  description: Localized;
}

/** What a complete first version can include. */
export const included: Localized[] = [
  { en: "Landing page for your first users", es: "Landing para captar tus primeros usuarios" },
  { en: "Web app, mobile app or both", es: "Aplicación web, móvil o ambas" },
  { en: "Accounts, payments and notifications", es: "Registro, pagos y notificaciones" },
  { en: "Admin panel for your team", es: "Panel de administración para tu equipo" },
  { en: "Analytics to see what people use", es: "Analítica para ver qué usa la gente" },
  { en: "Code and accounts in your name", es: "Código y cuentas a tu nombre" },
];

export const stages: Item[] = [
  {
    name: { en: "Prototype", es: "Prototipo" },
    description: {
      en: "Something people can click through, to test the idea with users and investors before paying for full development.",
      es: "Algo que se puede tocar, para probar la idea con usuarios e inversionistas antes de pagar el desarrollo completo.",
    },
  },
  {
    name: { en: "MVP", es: "MVP" },
    description: {
      en: "The real product with only what it needs to win its first users. Price and date in writing before we start.",
      es: "El producto real, solo con lo necesario para conseguir sus primeros usuarios. Precio y fecha por escrito antes de empezar.",
    },
  },
  {
    name: { en: "Launch", es: "Lanzamiento" },
    description: {
      en: "I put it live, measure how it is used and fix what the first users run into.",
      es: "Lo pongo en línea, mido cómo se usa y corrijo lo que encuentren los primeros usuarios.",
    },
  },
];

export const followUps: Item[] = [
  {
    name: { en: "A fixed monthly fee", es: "Tarifa fija mensual" },
    description: {
      en: "Maintenance, fixes and small adjustments are covered. Each large change gets an exact price before I start it.",
      es: "Cubre mantenimiento, correcciones y ajustes pequeños. Cada cambio grande lleva un monto exacto antes de empezarlo.",
    },
  },
  {
    name: { en: "Your team takes over", es: "Lo continúa tu equipo" },
    description: {
      en: "The code and accounts are already yours. I walk your developers through how everything works so they can carry on.",
      es: "El código y las cuentas ya son tuyos. Le explico a tu equipo cómo funciona todo para que siga por su cuenta.",
    },
  },
];
