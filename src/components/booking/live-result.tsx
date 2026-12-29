"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CancelBooking } from "@/components/booking/cancel-booking";
import { LiveBookingSummary } from "@/components/booking/live-booking-summary";
import { resultState } from "@/components/result/payment-result-view";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { startPayment, type BookingActor, type LiveBooking } from "@/lib/booking/live-booking";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { useHydrated } from "@/lib/use-hydrated";

type PanelProps = { locale: Locale; booking: LiveBooking; actor: BookingActor | null; preCsrf: string | null };

/**
 * Live booking state and actions. State comes only from the server (API-17/20), never from
 * the gateway return. Pay or retry starts a new API-19 attempt; "check status" re-reads;
 * cancel goes through API-18 (guests with a step-up code).
 */
export function LiveBookingPanel({ locale, booking, actor, preCsrf }: PanelProps) {
  const text = getMessages(locale).booking.result;
  const hydrated = useHydrated();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const payment = booking.payment;
  const state = payment ? resultState(payment) : "pending";
  const canPay = booking.status === "pending_payment" && state !== "review" && state !== "allocated"
    && (payment?.allowedActions.includes("pay_advance") || payment?.allowedActions.includes("retry_payment"));
  const heading = state === "review" ? text.states.review
    : booking.status === "expired" ? text.expiredBooking
      : booking.status === "pending_payment" || state === "allocated" ? text.states[state] : text.states.closed;

  async function pay() {
    if (!actor) { setNotice(text.errors.expired_session); return; }
    setBusy(true);
    setNotice("");
    const r = await startPayment(booking.id, actor, window.location.origin);
    if (r.ok && r.redirect) { window.location.assign(r.redirect); return; }
    setBusy(false);
    if (r.ok) { setNotice(text.started); router.refresh(); } else setNotice(text.errors[r.error]);
  }

  return (
    <>
      <Card className="space-y-3">
        <h2 className="text-xl font-semibold">{heading}</h2>
        <p>{state === "pending" || state === "review" ? text.doNotPay
          : booking.status === "expired" ? text.expiredBookingNote : text.note}</p>
        <div className="flex flex-wrap gap-3">
          {canPay && <Button onClick={pay} disabled={!hydrated || busy}>{state === "failed" || state === "expired" ? text.retry : text.pay}</Button>}
          <Button variant="secondary" disabled={!hydrated || busy} onClick={() => { setNotice(""); router.refresh(); }}>{text.check}</Button>
        </div>
        <p role="status" aria-live="polite">{notice}</p>
      </Card>
      <Card><LiveBookingSummary locale={locale} booking={booking} headingId="result-booking" /></Card>
      {actor && <Card><CancelBooking locale={locale} booking={booking} actor={actor} preCsrf={preCsrf} /></Card>}
    </>
  );
}

type Props = { locale: Locale; booking: LiveBooking | null; csrf: string | null; preCsrf?: string | null };

/** Live /booking/result for this browser's guest grant. */
export function LiveResult({ locale, booking, csrf, preCsrf = null }: Props) {
  const text = getMessages(locale).booking.result;
  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
      <h1 className="text-3xl font-semibold">{text.title}</h1>
      {booking
        ? <LiveBookingPanel locale={locale} booking={booking} actor={csrf ? { mode: "guest", csrf } : null} preCsrf={preCsrf} />
        : <Card className="space-y-3"><p>{text.none}</p></Card>}
      <Link href="/booking/track" className="inline-flex min-h-11 items-center underline">{text.track}</Link>
    </main>
  );
}
