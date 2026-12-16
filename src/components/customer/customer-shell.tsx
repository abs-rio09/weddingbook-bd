"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/customer/account-api";
import { getMessages, type Locale } from "@/lib/i18n/locale";

/** Signed-in customer frame: account navigation and sign-out (API-08). */
export function CustomerShell({ locale, current, children }: { locale: Locale; current: "bookings" | "profile"; children: ReactNode }) {
  const t = getMessages(locale).customer;
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    await postJson("/api/v1/auth/logout", {});
    // Full load, not a client navigation: drops every cached signed-in page from memory.
    window.location.replace("/");
  }
  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
      <nav aria-label={t.navigation} className="flex flex-wrap items-center gap-3">
        {(["bookings", "profile"] as const).map((key) => (
          <Link key={key} href={`/dashboard/${key}`} aria-current={current === key ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-sm underline">{t.titles[key]}</Link>
        ))}
        <Button variant="secondary" onClick={logout} disabled={busy}>{t.logout}</Button>
      </nav>
      <h1 className="text-3xl font-semibold">{t.titles[current]}</h1>
      {children}
    </main>
  );
}
