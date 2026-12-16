"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PHONE, postJson } from "@/lib/customer/account-api";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { useHydrated } from "@/lib/use-hydrated";

type Profile = { displayName: string; phone: string | null; updatedAt: string };

/** API-25: displayName and phone only, guarded by expectedUpdatedAt (409 when stale). */
export function CustomerProfileForm({ locale, profile }: { locale: Locale; profile: Profile }) {
  const t = getMessages(locale).customer;
  const hydrated = useHydrated();
  const [saved, setSaved] = useState(profile);
  const [name, setName] = useState(profile.displayName);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [status, setStatus] = useState("");
  const [alert, setAlert] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setStatus(""); setAlert("");
    const next: { name?: string; phone?: string } = {};
    if (!name.trim() || name.trim().length > 100) next.name = t.errors.name;
    if (phone.trim() && !PHONE.test(phone.trim())) next.phone = t.errors.phone;
    setErrors(next);
    if (next.name || next.phone) { document.getElementById(next.name ? "customer-name" : "customer-phone")?.focus(); return; }
    const body: Record<string, unknown> = { expectedUpdatedAt: saved.updatedAt };
    if (name.trim() !== saved.displayName) body.displayName = name.trim();
    const newPhone = phone.trim() || null;
    if (newPhone !== saved.phone) body.phone = newPhone;
    if (Object.keys(body).length === 1) { setStatus(t.saved); return; }
    setBusy(true);
    const r = await postJson<Profile>("/api/v1/customer/profile", body, "PATCH");
    setBusy(false);
    if (r.ok && r.data) { setSaved(r.data); setName(r.data.displayName); setPhone(r.data.phone ?? ""); setStatus(t.saved); return; }
    setAlert(!r.ok && r.status === 409 ? t.errors.changed : !r.ok && r.status === 401 ? t.errors.signedOut : t.errors.unavailable);
  }

  return (
    <Card>
      <form noValidate onSubmit={submit} aria-busy={busy} className="space-y-4">
        {alert && <p role="alert" className="rounded-md border border-danger p-3 text-sm text-danger">{alert}</p>}
        <Input id="customer-name" label={t.fields.name} value={name} maxLength={100} autoComplete="name" error={errors.name}
          onChange={(event) => setName(event.target.value)} />
        <Input id="customer-phone" label={t.fields.phone} type="tel" value={phone} maxLength={16} autoComplete="tel"
          hint={t.hints.phone} error={errors.phone} onChange={(event) => setPhone(event.target.value)} />
        <Button type="submit" disabled={!hydrated || busy}>{t.submit.profile}</Button>
        <p role="status" aria-live="polite">{status}</p>
      </form>
    </Card>
  );
}
