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
    <main id="main" className="mx-auto w-full max-w-[1200px] px-4 py-12 md:px-8">
      <section aria-labelledby="hero-title" className="max-w-2xl">
        <h1
          id="hero-title"
          className="font-display text-4xl font-semibold leading-tight text-text md:text-[56px]"
        >
          Hire the right people for your wedding
        </h1>
        <p className="mt-4 text-lg text-muted">
          Compare individual photographers, makeup artists, decorators and more
          by city, date and price. No mandatory package.
        </p>
      </section>

      <section id="services" aria-labelledby="services-title" className="mt-12">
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
