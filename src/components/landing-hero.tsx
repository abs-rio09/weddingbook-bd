export function LandingHero() {
  return (
    <section aria-labelledby="hero-title" className="max-w-2xl">
      <h1
        id="hero-title"
        lang="en"
        className="font-display text-4xl font-semibold leading-tight text-text md:text-[56px]"
      >
        Your day. Your people.
      </h1>
      <p lang="bn" className="mt-3 font-sans text-2xl text-primary md:text-3xl">
        আপনার আয়োজন, আপনার পছন্দের মানুষ।
      </p>
      <p lang="en" className="mt-6 text-lg text-muted">
        Find the right people for your special moments. Hire one service or plan
        your day, your way.
      </p>
      <p lang="bn" className="mt-3 text-base text-muted">
        বিশেষ মুহূর্তের জন্য খুঁজে নিন আপনার পছন্দের সেবাদাতা। প্রয়োজন অনুযায়ী একটি
        সেবাও বুক করতে পারেন।
      </p>
      <a
        href="#services"
        className="mt-6 inline-flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-sm bg-primary px-5 py-3 font-semibold text-surface"
      >
        <span lang="en">Explore services</span>
        <span lang="bn">সেবা খুঁজুন</span>
      </a>
    </section>
  );
}
