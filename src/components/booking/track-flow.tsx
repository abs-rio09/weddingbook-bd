"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LiveBookingSummary } from "@/components/booking/live-booking-summary";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatBDT } from "@/lib/format/bdt";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { useHydrated } from "@/lib/use-hydrated";
import { liveTracker, type LiveBooking, type TrackError } from "@/lib/booking/live-booking";
import { verifyMockTracking, type MockBooking } from "@/lib/mocks/bookings";

const tones = { pending_payment: "warning", confirmed: "success", cancelled: "danger", completed: "neutral" } as const;

/** Mock preview by default; with `live` it runs API-11 (track) → API-12 → API-17. */
export function TrackFlow({ locale, live }: { locale: Locale; live?: { preCsrf: string } }) {
  const hydrated = useHydrated();
  const text = getMessages(locale).tracking;
  const [stage, setStage] = useState<"request" | "code" | "result">("request");
  const [form, setForm] = useState({ reference: "", email: "", code: "" });
  const [error, setError] = useState<Partial<Record<"reference" | "email" | "code", string>>>({});
  const [failed, setFailed] = useState(false);
  const [booking, setBooking] = useState<MockBooking | null>(null);
  const [liveBooking, setLiveBooking] = useState<LiveBooking | null>(null);
  const [liveError, setLiveError] = useState<TrackError | null>(null);
  const [busy, setBusy] = useState(false);
  const tracker = useRef<ReturnType<typeof liveTracker> | null>(null);
  const liveText = text.live;
  const focusTarget = useRef<HTMLElement | null>(null);
  useEffect(() => { focusTarget.current?.focus(); }, [stage]);

  const field = (key: "reference" | "email" | "code") => ({
    name: key, value: form[key], error: error[key],
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value }),
  });
  const request = async (event: FormEvent) => {
    event.preventDefault();
    const missing = { reference: form.reference.trim() ? undefined : text.required, email: form.email.trim() ? undefined : text.required };
    setError(missing);
    setLiveError(null);
    if (missing.reference || missing.email || busy) return;
    if (live) {
      tracker.current ??= liveTracker(live.preCsrf);
      setBusy(true);
      const r = await tracker.current.request(form.reference, form.email);
      setBusy(false);
      if (!r.ok) { setLiveError(r.error); return; }
    }
    setStage("code"); // Generic response whether or not the booking exists.
  };
  const verify = async (event: FormEvent) => {
    event.preventDefault();
    if (live && tracker.current) {
      if (busy) return;
      setBusy(true);
      const r = await tracker.current.verify(form.code);
      setBusy(false);
      setFailed(!r.ok && r.error === "invalid_code");
      setLiveError(r.ok || r.error === "invalid_code" ? null : r.error);
      if (r.ok) { setLiveBooking(r.value); setStage("result"); }
      return;
    }
    const found = verifyMockTracking(form.reference, form.email, form.code);
    setFailed(!found);
    if (found) { setBooking(found); setStage("result"); }
  };
  const restart = () => { setForm({ reference: "", email: "", code: "" }); setFailed(false); setBooking(null); setLiveBooking(null); setLiveError(null); setStage("request"); };
  const day = (iso: string) => new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", { dateStyle: "full", timeZone: "Asia/Dhaka" })
    .format(new Date(`${iso}T12:00:00+06:00`));

  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-xl px-4 py-12">
      <h1 className="text-3xl font-semibold">{text.title}</h1>
      <p className="mt-2 text-muted">{text.intro}</p>
      <p role="note" className="mt-4 rounded-md border border-warning p-3 text-sm">{live ? liveText.preview : text.preview}</p>
      {liveError && <p role="alert" className="mt-4 rounded-md border border-danger p-3 text-sm text-danger">{liveText.errors[liveError]}</p>}
      <Card className="mt-6">
        {stage === "request" && (
          <form noValidate onSubmit={request} className="space-y-4">
            <Input id="reference" label={text.reference} autoComplete="off" {...field("reference")} />
            <Input id="email" label={text.email} type="email" autoComplete="email" {...field("email")} />
            <Button type="submit" disabled={!hydrated || busy}>{text.send}</Button>
          </form>
        )}
        {stage === "code" && (
          <form noValidate onSubmit={verify} className="space-y-4">
            <p role="status" ref={(node) => { focusTarget.current = node; }} tabIndex={-1}>{live ? liveText.sent : text.sent}</p>
            <Input id="code" label={live ? liveText.code : text.code} inputMode="numeric" autoComplete="one-time-code" maxLength={live ? 8 : 6}
              error={failed ? text.failed : undefined} name="code" value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value })} />
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={!hydrated || busy}>{text.verify}</Button>
              <Button variant="secondary" onClick={restart}>{text.restart}</Button>
            </div>
          </form>
        )}
        {stage === "result" && liveBooking && (
          <div ref={(node) => { focusTarget.current = node?.querySelector("h2") ?? null; }} className="space-y-3">
            <LiveBookingSummary locale={locale} booking={liveBooking} headingId="booking-title" />
            <p className="text-sm text-muted">{text.privacy}</p>
            <Link href="/booking/result" className="inline-flex min-h-11 items-center text-primary underline">{liveText.payment}</Link>
          </div>
        )}
        {stage === "result" && booking && (
          <section aria-labelledby="booking-title" className="space-y-2">
            <h2 id="booking-title" ref={(node) => { focusTarget.current = node; }} tabIndex={-1} className="text-xl font-semibold">{booking.reference}</h2>
            <p>{text.status}: <Badge tone={tones[booking.status]}>{text.statuses[booking.status]}</Badge></p>
            <p>{text.service}: {booking.service}</p>
            <p>{text.worker}: {booking.worker}</p>
            <p>{text.date}: <time dateTime={booking.date}>{day(booking.date)}</time></p>
            <p>{text.paid}: {formatBDT(booking.paidMinor, locale)}</p>
            <p>{text.due}: {formatBDT(booking.dueMinor, locale)}</p>
            <p className="text-sm text-muted">{text.privacy}</p>
            <Button variant="secondary" onClick={restart}>{text.restart}</Button>
          </section>
        )}
      </Card>
    </main>
  );
}
