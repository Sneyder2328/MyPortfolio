export interface PlayApp {
  /** Suffix of the com.sneyderangulo.* package, and name of the icon file. */
  id: string;
  name: {
    en: string;
    es: string;
  };
}

export const PLAY_DEVELOPER_URL =
  "https://play.google.com/store/apps/dev?id=6965930742256767055";

export const playApps: PlayApp[] = [
  {
    id: "granjacriolla",
    name: { en: "Granja Criolla", es: "Granja Criolla" },
  },
  { id: "frontline1917", name: { en: "Frontline 1917", es: "Frontline 1917" } },
  {
    id: "spidersolitaire",
    name: { en: "Spider Solitaire", es: "Solitario Spider" },
  },
  { id: "minesweeper", name: { en: "Minesweeper", es: "Buscaminas" } },
  { id: "mexicantrain", name: { en: "Mexican Train", es: "Mexican Train" } },
  { id: "handandfoot", name: { en: "Hand and Foot", es: "Hand and Foot" } },
  { id: "calculator", name: { en: "Calculator", es: "Calculadora" } },
  { id: "clock", name: { en: "Alarm Clock", es: "Despertador" } },
  { id: "notes", name: { en: "Notepad", es: "Bloc de notas" } },
];

export function playUrl(app: PlayApp, language: "en" | "es") {
  return `https://play.google.com/store/apps/details?id=com.sneyderangulo.${app.id}&hl=${language}`;
}
