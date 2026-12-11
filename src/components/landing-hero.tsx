import { getMessages, type Locale } from "@/lib/i18n/locale";

export function LandingHero({ locale = "en" }: { locale?: Locale }) {
  const text = getMessages(locale).home;
  return (
    <section lang={locale} aria-labelledby="hero-title" className="max-w-2xl">
      <h1 id="hero-title" className="font-display text-4xl font-semibold leading-tight text-text md:text-[56px]">
        {text.title}
      </h1>
      <p className="mt-6 text-lg text-muted">{text.tagline}</p>
      <a href="#services"
        className="mt-6 inline-flex min-h-11 items-center rounded-sm bg-primary px-5 py-3 font-semibold text-surface">
        {text.cta}
      </a>
    </section>
  );
}
