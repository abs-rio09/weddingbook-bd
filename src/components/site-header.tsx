"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { getMessages, localeCookie, parseLocale, type Locale } from "@/lib/i18n/locale";
import { siteNavigation } from "./site-navigation";

export function SiteHeader({ locale = "en" }: { locale?: Locale }) {
  const text = getMessages(locale).shell;
  const links = siteNavigation(locale);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const toggle = useRef<HTMLButtonElement>(null);
  const linkClass = "inline-flex min-h-11 items-center rounded-sm px-3 hover:text-primary hover:underline";
  return (
    <header className="border-b border-border bg-surface" lang={locale}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center font-display text-2xl font-semibold text-primary">
          {text.brand}
        </Link>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">{text.language}</span>
            <select value={locale} className="min-h-11 rounded-sm border border-control-border bg-surface px-2"
              onChange={(event) => {
                document.cookie = localeCookie(parseLocale(event.target.value), location.protocol === "https:");
                location.reload();
              }}>
              <option value="en" lang="en">{text.english}</option>
              <option value="bn" lang="bn">{text.bangla}</option>
            </select>
          </label>
          <button ref={toggle} type="button" aria-expanded={open} aria-controls="primary-navigation"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-control-border px-3 md:hidden"
            onClick={() => setOpen(!open)}>
            <span aria-hidden="true">☰</span>{open ? text.closeMenu : text.menu}
          </button>
        </div>
        <nav id="primary-navigation" aria-label={text.navigation}
          className={(open ? "block" : "hidden") + " w-full md:block"}>
          <ul className="flex flex-col gap-1 md:flex-row md:flex-wrap">
            {[...links.primary, ...links.policies].map(({ href, label }) => (
              <li key={href}>
                <Link href={href} onClick={() => setOpen(false)} aria-current={href === pathname ? "page" : undefined}
                  className={linkClass}>{label}</Link>
              </li>
            ))}
          </ul>
          <div role="group" aria-label={links.previewLabel}
            className="mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-2">
            <span className="text-sm font-semibold text-muted">{links.previewLabel}</span>
            <ul className="flex flex-wrap gap-1">
              {links.previews.map(({ href, label }) => (
                <li key={href}><Link href={href} onClick={() => setOpen(false)}
                  aria-current={href === pathname ? "page" : undefined}
                  className={linkClass + " border border-control-border"}>{label}</Link></li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
    </header>
  );
}
