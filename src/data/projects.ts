export interface Project {
  id: string;
  /** Some products have another name in each language */
  title: string | { en: string; es: string };
  date: string;
  description: {
    en: string;
    es: string;
  };
  tags: string[];
  image: string;
  website: string;
  githubRepo?: string;
  googlePlay?: string;
}

/** A short selection, in display order. Smaller apps go in apps.ts. */
export const projects: Project[] = [
  {
    id: "finve",
    title: "Finve",
    date: "2026",
    description: {
      en: "Web and Android app for investors to track their holdings, follow market movements and see their whole portfolio in one place.",
      es: "Aplicación web y Android para inversionistas: siguen el mercado, registran sus operaciones y ven todo su portafolio en un solo lugar.",
    },
    tags: ["TypeScript", "React", "NestJS", "PostgreSQL"],
    image: "/images/screenshot_finve.webp",
    website: "https://www.finve.net/",
    googlePlay: "https://play.google.com/store/apps/details?id=net.finve.app",
  },
  {
    id: "cuadralo-app",
    title: "Cuadralo.app",
    date: "2026",
    description: {
      en: "Marketplace that connects groups who need private transportation with verified providers. It covers provider onboarding, vehicle management and quotes, plus an admin panel to run the operation.",
      es: "Plataforma que conecta a grupos que necesitan transporte privado con proveedores verificados. Incluye registro de proveedores, vehículos, cotizaciones y un panel para administrar la operación.",
    },
    tags: ["TypeScript", "React", "NestJS", "PostgreSQL", "Firebase"],
    image: "/images/screenshot_cuadralo.webp",
    website: "https://cuadralo.app/",
  },
  {
    id: "aprende-con-cosmos",
    title: { en: "Learn with Cosmos", es: "Aprende con Cosmos" },
    date: "2026",
    description: {
      en: "Learning platform for kids aged 3 to 12. A short mission every day with math, reading, English, science and geography, and a profile for each child.",
      es: "Plataforma educativa para niños de 3 a 12 años. Una misión corta cada día con matemáticas, lectura, inglés, ciencias y geografía, y un perfil para cada hijo.",
    },
    tags: ["TypeScript", "React", "React Native", "NestJS", "PostgreSQL"],
    image: "/images/screenshot_aprende_con_cosmos.webp",
    website: "https://cosmos.sneyderangulo.com/",
  },
  {
    id: "las-lobas-tours",
    title: "Las Lobas Tours",
    date: "2025",
    description: {
      en: "Landing page for my own tour transportation business, with services, videos and booking requests through WhatsApp.",
      es: "Página web de mi propio negocio de transporte turístico, con servicios, videos y solicitudes de reserva por WhatsApp.",
    },
    tags: ["Next.js", "React", "TypeScript", "Tailwind"],
    image: "/images/screenshot_las_lobas_tours.webp",
    website: "https://laslobastours.com/",
  },
];
