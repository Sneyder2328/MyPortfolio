export interface Project {
  id: string;
  title: string;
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
  /** Built for a paying client. Surfaces a badge. */
  clientWork?: boolean;
}

/** A short selection, in display order. Smaller apps go in apps.ts. */
export const projects: Project[] = [
  {
    id: "las-lobas-tours",
    title: "Las Lobas Tours",
    date: "2025",
    description: {
      en: "Website for a tour transportation company in Venezuela. It presents their services, customer testimonials and videos, and takes booking requests through WhatsApp.",
      es: "Página web para una empresa de transporte turístico. Presenta sus servicios, testimonios de clientes y videos, y recibe las solicitudes de reserva por WhatsApp.",
    },
    tags: ["Next.js", "React", "TypeScript", "Tailwind"],
    image: "/images/screenshot_las_lobas_tours.webp",
    website: "https://laslobastours.com/",
    clientWork: true,
  },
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
    id: "bcv-rates",
    title: "El Cambio",
    date: "2026",
    description: {
      en: "Currency converter with the official exchange rates published by Venezuela's central bank, including their history.",
      es: "Convertidor de bolívares, dólares y euros con las tasas oficiales del Banco Central de Venezuela y su histórico.",
    },
    tags: ["TypeScript", "React", "Node.js", "PostgreSQL"],
    image: "/images/screenshot_bcv_rates.webp",
    website: "https://cambio.sneyderangulo.com/",
    githubRepo: "https://github.com/Sneyder2328/bcv-rates",
  },
];
