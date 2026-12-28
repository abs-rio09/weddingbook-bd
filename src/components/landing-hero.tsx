import type { ReactNode } from "react";
import { HeroStage } from "@/components/home/hero-stage";
import { DriftingPetals, Garland, Shapla } from "@/components/home/ornaments";
import { buttonClass } from "@/components/ui/button-class";
import { getMessages, type Locale } from "@/lib/i18n/locale";

export function LandingHero({ locale = "en", children }: { locale?: Locale; children?: ReactNode }) {
  const { home: text, homeV2: more } = getMessages(locale);
  return (
    <section lang={locale} aria-labelledby="hero-title" className="hero on-velvet">
      <HeroStage pauseLabel={more.pause} playLabel={more.play}>
        <Garland />
        <DriftingPetals />
        <div className="hero-grid">
          <div className="hero-copy">
            <h1 id="hero-title" className="hero-title">{text.title}</h1>
            <p className="hero-tagline">{text.tagline}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a href="#services" className={buttonClass("gold", "px-7 text-lg")}>{text.cta}</a>
              <a href="#how" className="inline-flex min-h-11 items-center underline decoration-gold underline-offset-8 hover:decoration-2">{more.howLink}</a>
            </div>
          </div>
          <Shapla />
        </div>
      </HeroStage>
      {children}
    </section>
  );
}
