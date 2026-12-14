"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { formatBDT } from "@/lib/format/bdt";
import { demoAccount, demoAccountBookings } from "@/lib/mocks/account";

export const accountRoutes = { login: "/login", register: "/register", forgot: "/forgot-password", bookings: "/dashboard/bookings", profile: "/dashboard/profile" } as const;
export type AccountScreen = keyof typeof accountRoutes;
type Field = "name" | "email" | "password";
export function AccountView({ locale, screen }: { locale: Locale; screen: AccountScreen }) {
  const t = getMessages(locale).account;
  const bookings: ReadonlyArray<(typeof demoAccountBookings)[number]> = demoAccountBookings;
  const [values, setValues] = useState({ name: screen === "profile" ? demoAccount.name[locale] : "", email: screen === "profile" ? demoAccount.email : "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, boolean>>>({});
  const [notice, setNotice] = useState("");
  const fields: Field[] = [
    ...(screen === "register" || screen === "profile" ? ["name" as const] : []), "email",
    ...(screen === "login" || screen === "register" ? ["password" as const] : []),
  ];
  return <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
    <p className="rounded-md border border-control-border bg-surface p-4 text-sm">{t.preview}</p>
    <nav aria-label={t.navigation} className="flex flex-wrap gap-3">
      {(Object.keys(accountRoutes) as AccountScreen[]).map((key) => <Link key={key} href={accountRoutes[key]} aria-current={screen === key ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-sm underline">{t.titles[key]}</Link>)}
    </nav>
    <h1 className="text-3xl font-semibold">{t.titles[screen]}</h1>
    {screen === "bookings" ? <>
      <p>{t.historyNote}</p>{bookings.length === 0 ? <EmptyState id="account-empty" locale={locale} title={getMessages(locale).states.empty} description={getMessages(locale).states.emptyHint} /> : <ul className="grid gap-4 sm:grid-cols-2">{demoAccountBookings.map((booking) => <li key={booking.id}><Card>
        <h2 className="text-xl font-semibold">{booking.service[locale]}</h2>
        <dl className="mt-3 space-y-2"><dt>{t.reference}</dt><dd className="break-words">{booking.id}</dd>
          <dt>{t.date}</dt><dd><time dateTime={booking.date}>{booking.date}</time></dd>
          <dt>{t.status}</dt><dd>{t.statuses[booking.status]}</dd>
          <dt>{t.total}</dt><dd>{formatBDT(booking.totalMinor, locale)}</dd>
          <dt>{t.advance}</dt><dd>{formatBDT(booking.advanceMinor, locale)}</dd>
        </dl>
      </Card></li>)}</ul>}
      <Link href="/booking/track" className="inline-flex min-h-11 items-center rounded-sm underline">{t.track}</Link>
    </> : <Card>
      <p id="account-guidance" className="mb-4 text-sm text-muted">{t.guidance}</p>
      <form noValidate aria-describedby="account-guidance" className="space-y-4" onSubmit={(event) => {
        event.preventDefault(); setNotice("");
        const next: Partial<Record<Field, boolean>> = {};
        if (fields.includes("name") && (values.name.trim().length < 2 || values.name.length > 150)) next.name = true;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) || values.email.length > 254) next.email = true;
        // Sample-input validation only, not a new real authentication/password policy.
        if (fields.includes("password") && (!values.password.trim() || values.password.length > 128)) next.password = true;
        setErrors(next);
        const first = fields.find((field) => next[field]);
        if (first) { event.currentTarget.querySelector<HTMLInputElement>(`#account-${first}`)?.focus(); return; }
        setValues((current) => ({ ...current, password: "" })); setNotice(t.inactive);
      }}>
        {fields.map((field) => <Input key={field} id={`account-${field}`} label={t.fields[field]} type={field === "name" ? "text" : field}
          value={values[field]} required autoComplete="off" readOnly={screen === "profile" && field === "email"}
          maxLength={field === "name" ? 150 : field === "email" ? 254 : 128} error={errors[field] ? t.errors[field] : undefined}
          onChange={(event) => setValues((current) => ({ ...current, [field]: event.target.value }))} />)}
        <Button type="submit">{t.submit[screen]}</Button>
      </form>
      <p role="status" aria-live="polite" className="mt-4">{notice}</p>
    </Card>}
  </main>;
}
