/** Digits only, international format — required by the wa.me short link. */
export const WHATSAPP_NUMBER = "584145551727";

/** The same number, as shown to visitors. */
export const PHONE_DISPLAY = "+58 414 555 1727";

const STARTUP_MESSAGE =
  "Hola Sneyder, vi tu página y quiero conversar sobre un MVP para mi idea.";

const PREFILLED_MESSAGE = {
  en: "Hi Sneyder, I saw your site and I'd like to talk about a system for my business.",
  es: "Hola Sneyder, vi tu página y quiero conversar sobre un sistema para mi negocio.",
} as const;

export function whatsappLink(language: "en" | "es", topic?: string) {
  const message = topic
    ? `${PREFILLED_MESSAGE[language]} (${topic})`
    : PREFILLED_MESSAGE[language];

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

const BOOKING_URL = "https://calendly.com/sneyder2328/30min";

/**
 * Where the main call to action leads: remote clients pick a time on the
 * calendar, while businesses in Venezuela start the conversation on WhatsApp.
 */
export function primaryContact(language: "en" | "es", topic?: string) {
  return language === "en"
    ? ({ channel: "calendar", href: BOOKING_URL } as const)
    : ({ channel: "whatsapp", href: whatsappLink(language, topic) } as const);
}

/** The same split, for founders who want a prototype or an MVP. */
export function startupContact(language: "en" | "es") {
  return language === "en"
    ? primaryContact("en")
    : ({
        channel: "whatsapp",
        href: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(STARTUP_MESSAGE)}`,
      } as const);
}
