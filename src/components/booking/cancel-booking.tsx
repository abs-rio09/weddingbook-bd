"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bookingCanceller, type BookingActor, type LiveBooking } from "@/lib/booking/live-booking";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { useHydrated } from "@/lib/use-hydrated";

type Props = { locale: Locale; booking: LiveBooking; actor: BookingActor; preCsrf: string | null };
type Stage = "closed" | "reason" | "code" | "done";

/**
 * API-18 cancellation panel. Pending bookings are cancelled at once; confirmed ones become a
 * cancellation request. Guests re-prove the booking email (step-up code) before the call.
 */
export function CancelBooking({ locale, booking, actor, preCsrf }: Props) {
  const text = getMessages(locale).booking.result.cancel;
  const hydrated = useHydrated();
  const router = useRouter();
  // Rebuilt when the page re-renders with a new pre-session token (API-12 rotates it).
  const canceller = useRef<{ pre: string | null; c: ReturnType<typeof bookingCanceller> } | null>(null);
  const get = () => {
    if (!canceller.current || canceller.current.pre !== preCsrf) canceller.current = { pre: preCsrf, c: bookingCanceller(booking.id, actor, preCsrf) };
    return canceller.current.c;
  };
  const [stage, setStage] = useState<Stage>("closed");
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [fieldError, setFieldError] = useState<{ reason?: string; code?: string }>({});
  const [alert, setAlert] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  if (booking.status !== "pending_payment" && booking.status !== "confirmed") return null;

  async function finish() {
    const r = await get().cancel(reason);
    if (!r.ok) {
      if (r.error === "step_up" && get().needsCode) { canceller.current = null; setStage("reason"); setCode(""); router.refresh(); }
      setAlert(text.errors[r.error]);
      return;
    }
    setDone(r.value === "cancelled" ? text.cancelled : text.requested);
    setStage("done");
    router.refresh();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setAlert("");
    if (stage === "reason") {
      if (!reason.trim() || reason.trim().length > 1000) {
        setFieldError({ reason: text.reasonError }); document.getElementById("cancel-reason")?.focus(); return;
      }
      setFieldError({});
      setBusy(true);
      if (get().needsCode) {
        const r = await get().requestCode();
        if (r.ok) setStage("code"); else setAlert(text.errors[r.error]);
      } else {
        await finish();
      }
      setBusy(false);
      return;
    }
    if (stage === "code") {
      if (!/^[0-9]{8}$/.test(code.trim())) { setFieldError({ code: text.errors.invalid_code }); document.getElementById("cancel-code")?.focus(); return; }
      setFieldError({});
      setBusy(true);
      const v = await get().verify(code);
      if (!v.ok) {
        if (v.error === "invalid_code") { setFieldError({ code: text.errors.invalid_code }); document.getElementById("cancel-code")?.focus(); }
        else setAlert(text.errors[v.error]);
      } else {
        await finish();
      }
      setBusy(false);
    }
  }

  if (stage === "done") return <p role="status" className="font-semibold">{done}</p>;
  if (stage === "closed") {
    return <Button variant="secondary" disabled={!hydrated} onClick={() => setStage("reason")}>{text.open}</Button>;
  }
  return (
    <form noValidate onSubmit={submit} aria-busy={busy} aria-label={text.open} className="space-y-3">
      <p>{booking.status === "confirmed" ? text.confirmedNote : text.pendingNote}</p>
      {alert && <p role="alert" className="rounded-md border border-danger p-3 text-sm text-danger">{alert}</p>}
      <Input id="cancel-reason" label={text.reason} value={reason} maxLength={1000} error={fieldError.reason}
        disabled={stage === "code"} onChange={(event) => setReason(event.target.value)} />
      {stage === "code" && <>
        <p>{text.codeSent}</p>
        <Input id="cancel-code" label={text.code} value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={8}
          error={fieldError.code} onChange={(event) => setCode(event.target.value)} />
      </>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="danger" disabled={!hydrated || busy}>
          {stage === "reason" && actor.mode === "guest" ? text.sendCode : text.confirm}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => { setStage("closed"); setAlert(""); setFieldError({}); }}>{text.keep}</Button>
      </div>
    </form>
  );
}
