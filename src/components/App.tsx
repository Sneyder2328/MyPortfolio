import { LanguageProvider, type Language } from "../context/LanguageContext";
import { Navbar } from "./layout/Navbar";
import { Footer } from "./layout/Footer";
import { Hero } from "./sections/Hero";
import { Services } from "./sections/Services";
import { Startups } from "./sections/Startups";
import { Projects } from "./sections/Projects";
import { About } from "./sections/About";
import { Contact } from "./sections/Contact";

interface AppProps {
  language: Language;
  /** Year of the build, so the prerendered footer matches on hydration. */
  buildYear: number;
}

export function App({ language, buildYear }: AppProps) {
  return (
    <LanguageProvider language={language}>
      <div className="min-h-screen bg-black text-white">
        <Navbar />
        <main>
          <Hero />
          <Services />
          <Startups />
          <Projects />
          <About />
          <Contact />
        </main>
        <Footer buildYear={buildYear} />
      </div>
    </LanguageProvider>
  );
}

