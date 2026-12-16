"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { isEmailAddress, postJson, safeNext } from "@/lib/customer/account-api";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { useHydrated } from "@/lib/use-hydrated";

export type AuthScreen = "login" | "register" | "forgot";
type Field = "name" | "email" | "password";
const FIELDS: Record<AuthScreen, Field[]> = { login: ["email", "password"], register: ["name", "email", "password"], forgot: ["email"] };

/** Live sign-in (API-07), customer signup (API-06) and reset request (API-09). Generic answers, no enumeration. */
export function LiveAuthForm({ locale, screen }: { locale: Locale; screen: AuthScreen }) {
  const t = getMessages(locale).customer;
  const hydrated = useHydrated();
  const router = useRouter();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [alert, setAlert] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  const fields = FIELDS[screen];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setAlert("");
    const next: Partial<Record<Field, string>> = {};
    if (fields.includes("name") && (!values.name.trim() || values.name.trim().length > 100)) next.name = t.errors.name;
    if (!isEmailAddress(values.email)) next.email = t.errors.email;
    if (screen === "register" && (values.password.length < 10 || values.password.length > 128)) next.password = t.errors.password;
    if (screen === "login" && (!values.password || values.password.length > 128)) next.password = t.errors.loginPassword;
    setErrors(next);
    const first = fields.find((f) => next[f]);
    if (first) { document.getElementById(`customer-${first}`)?.focus(); return; }
    setBusy(true);
    const email = values.email.trim();
    if (screen === "login") {
      const login = await postJson<{ next?: string }>("/api/v1/auth/login", { email, password: values.password });
      setValues((v) => ({ ...v, password: "" }));
      if (login.ok) { router.replace(safeNext(login.data?.next)); router.refresh(); return; }
      setBusy(false);
      setAlert(login.status === 401 ? t.errors.credentials : login.status === 403 && login.code === "FORBIDDEN" ? t.errors.inactive : t.errors.unavailable);
      return;
    }
    const r = screen === "register"
      ? await postJson("/api/v1/auth/signup", { email, password: values.password, displayName: values.name.trim() })
      : await postJson("/api/v1/auth/reset-request", { email });
    setValues((v) => ({ ...v, password: "" }));
    setBusy(false);
    if (r.ok) { setDone(screen === "register" ? t.accepted.register : t.accepted.forgot); return; }
    setAlert(t.errors.unavailable);
  }

  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-md space-y-6 px-4 py-8">
      <h1 className="text-3xl font-semibold">{t.titles[screen]}</h1>
      <Card>
        {done ? <p role="status">{done}</p> : (
          <form noValidate onSubmit={submit} aria-busy={busy} className="space-y-4">
            {alert && <p role="alert" className="rounded-md border border-danger p-3 text-sm text-danger">{alert}</p>}
            {fields.map((field) => (
              <Input key={field} id={`customer-${field}`} label={t.fields[field]} value={values[field]} error={errors[field]}
                type={field === "name" ? "text" : field} maxLength={field === "name" ? 100 : field === "email" ? 254 : 128}
                autoComplete={field === "name" ? "name" : field === "email" ? "email" : screen === "login" ? "current-password" : "new-password"}
                hint={field === "password" && screen === "register" ? t.hints.password : undefined}
                onChange={(event) => setValues((v) => ({ ...v, [field]: event.target.value }))} />
            ))}
            <Button type="submit" disabled={!hydrated || busy}>{t.submit[screen]}</Button>
          </form>
        )}
      </Card>
      <nav aria-label={t.navigation} className="flex flex-col gap-2">
        {screen !== "login" && <Link href="/login" className="inline-flex min-h-11 items-center underline">{t.links.login}</Link>}
        {screen !== "register" && <Link href="/register" className="inline-flex min-h-11 items-center underline">{t.links.register}</Link>}
        {screen === "login" && <Link href="/forgot-password" className="inline-flex min-h-11 items-center underline">{t.links.forgot}</Link>}
      </nav>
    </main>
  );
}
