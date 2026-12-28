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
  const linkClass = "nav-link inline-flex min-h-11 items-center px-2.5";
  const link = ({ href, label }: { href: string; label: string }) => (
    <li key={href}>
      <Link href={href} onClick={() => setOpen(false)} aria-current={href === pathname ? "page" : undefined}
        className={linkClass}>{label}</Link>
    </li>
  );
  return (
    <header className="relative z-10 border-b border-gold bg-surface" lang={locale}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}>
      <div className="relative mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-3 px-4 py-2 md:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center font-display text-2xl font-semibold text-primary md:text-3xl">
          {text.brand}
        </Link>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">{text.language}</span>
            <select value={locale} className="field field-select min-h-11 pl-3 pr-10"
              onChange={(event) => {
                document.cookie = localeCookie(parseLocale(event.target.value), location.protocol === "https:");
                location.reload();
              }}>
              <option value="en" lang="en">{text.english}</option>
              <option value="bn" lang="bn">{text.bangla}</option>
            </select>
          </label>
          <button ref={toggle} type="button" aria-expanded={open} aria-controls="primary-navigation"
            className="btn btn-secondary inline-flex min-h-11 items-center gap-2 px-4 md:hidden"
            onClick={() => setOpen(!open)}>
            <span aria-hidden="true">☰</span>{open ? text.closeMenu : text.menu}
          </button>
        </div>
        <nav id="primary-navigation" aria-label={text.navigation}
          className={(open ? "block" : "hidden") + " w-full md:block"}>
          <ul className="-mx-3 flex flex-col md:flex-row md:flex-wrap lg:absolute lg:right-40 lg:top-2 lg:mx-0">{links.primary.map(link)}</ul>
          <div className="-mx-3 mt-1 border-t border-border pt-1 text-sm text-muted md:flex md:flex-wrap md:items-center md:justify-between">
            <ul className="flex flex-col md:flex-row md:flex-wrap">{links.policies.map(link)}</ul>
            <div role="group" aria-label={links.previewLabel} className="flex flex-wrap items-center">
              <span className="px-3 font-semibold">{links.previewLabel}</span>
              <ul className="flex flex-wrap">{links.previews.map(link)}</ul>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
