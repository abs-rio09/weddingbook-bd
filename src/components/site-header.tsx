import Link from "next/link";

const navItems = [
  { href: "/#services", label: "Services" },
  { href: "/#workers", label: "Find workers" },
  { href: "/#track", label: "Track booking" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-3 md:px-8">
        <Link
          href="/"
          className="font-display text-2xl font-semibold text-primary"
        >
          WeddingBook BD
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-2">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-sm px-3 text-text hover:text-primary hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
