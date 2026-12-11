import { LandingHero } from "@/components/landing-hero";

const services = [
  "Photographer",
  "Videographer",
  "Makeup artist",
  "Mehendi artist",
  "Decorator",
  "Caterer",
] as const;

export default function Home() {
  return (
    <main id="main" tabIndex={-1} lang="en" className="mx-auto w-full max-w-[1200px] px-4 py-12 md:px-8">
      <LandingHero />

      <section id="services" tabIndex={-1} aria-labelledby="services-title" className="mt-12">
        <h2 id="services-title" className="text-2xl font-semibold">
          Services
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {services.map((name) => (
            <li
              key={name}
              className="rounded-md border border-border bg-surface p-4"
            >
              {name}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          Worker search, profiles and booking are being built and are not
          available yet.
        </p>
      </section>
    </main>
  );
}
