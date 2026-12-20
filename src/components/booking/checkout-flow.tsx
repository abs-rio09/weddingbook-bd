"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  EVENT_TYPES, liveDriver, mockDriver, type Amounts, type CheckoutDriver, type CheckoutError, type LiveConfig,
} from "@/lib/booking/checkout-driver";
import { isBdMobile, isEmail, remainingMinor, type CheckoutContext } from "@/lib/catalog/mock-checkout";
import { formatBDT } from "@/lib/format/bdt";
import { formatText } from "@/lib/i18n/catalog-tools";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { useHydrated } from "@/lib/use-hydrated";

const STEPS = ["event", "guest", "verify", "review", "done"] as const;
type Field = "date" | "name" | "email" | "phone" | "address" | "code" | "terms";
type Values = Record<Exclude<Field, "terms"> | "notes" | "eventType", string> & { terms: boolean };

type Props = { locale: Locale; context: CheckoutContext; live?: LiveConfig };

export function CheckoutFlow({ locale, context, live }: Props) {
  const hydrated = useHydrated();
  const text = getMessages(locale).booking;
  const { offer, worker, dates } = context;
  const driverRef = useRef<CheckoutDriver | null>(null);
  // Built on first use in the browser: the live driver needs the page origin.
  const driver = () => (driverRef.current ??= live ? liveDriver(live, window.location.origin) : mockDriver(context));
  const isLive = Boolean(live);
  // Signed-in customers skip the email code step (index 2); indices stay the same.
  const customer = live?.actor === "customer";
  const flow = customer ? [0, 1, 3, 4] : [0, 1, 2, 3, 4];
  const codeLength = isLive ? 8 : 6;
  const [step, setStep] = useState(0);
  const position = flow.indexOf(step);
  const [values, setValues] = useState<Values>({
    date: "", eventType: EVENT_TYPES[0], notes: "", name: live?.prefill?.name ?? "", email: "", phone: live?.prefill?.phone ?? "",
    address: "", code: "", terms: false,
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<CheckoutError | null>(null);
  const [busy, setBusy] = useState(false);
  const [amounts, setAmounts] = useState<Amounts | null>(null);
  const [reference, setReference] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => { if (moved.current) heading.current?.focus(); moved.current = true; }, [step]);

  const numbers = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const day = (iso: string) => new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", { dateStyle: "full", timeZone: "Asia/Dhaka" })
    .format(new Date(`${iso}T12:00:00+06:00`));
  const bind = (field: Exclude<Field, "terms"> | "notes" | "eventType") => ({
    name: field, value: values[field], error: field === "notes" || field === "eventType" ? undefined : errors[field],
    onChange: (event: { target: { value: string } }) => setValues({ ...values, [field]: event.target.value }),
  });
  const checks: Record<number, Partial<Record<Field, boolean>>> = {
    0: { date: dates.includes(values.date) },
    1: { name: values.name.trim().length > 0, email: isEmail(values.email), phone: isBdMobile(values.phone),
      ...(isLive ? { address: values.address.trim().length > 0 && values.address.length <= 500 } : {}) },
    2: { code: new RegExp(`^[0-9]{${codeLength}}$`).test(values.code.trim()) },
    3: isLive ? { terms: values.terms } : {},
  };

  // Runs the server step for the current form step; a failure keeps the user on this step.
  async function act(): Promise<boolean> {
    const d = driver();
    if (step === 0) {
      const r = await d.quote({ date: values.date, eventType: values.eventType });
      if (r.ok && isLive) setAmounts(r.value);
      return report(r.ok ? null : r.error);
    }
    if (step === 1) { const r = await d.start(values.email); return report(r.ok ? null : r.error); }
    if (step === 2) { const r = await d.verify(values.code); return report(r.ok ? null : r.error); }
    if (step === 3) {
      const r = await d.book({ ...values });
      if (!r.ok) return report(r.error);
      setReference(r.value.reference);
      if (r.value.redirect) { window.location.assign(r.value.redirect); return false; }
    }
    return true;
  }
  function report(error: CheckoutError | null): boolean {
    if (error === "invalid_code") { setErrors({ code: text.errors.code }); document.getElementById("code")?.focus(); return false; }
    if (error === "date_unavailable" && step === 0) { setErrors({ date: text.live.errors.date_unavailable }); document.getElementById("date")?.focus(); return false; }
    setFailure(error);
    return error === null;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setFailure(null);
    const failed = Object.entries(checks[step] ?? {}).filter(([, ok]) => !ok).map(([field]) => field as Field);
    setErrors(Object.fromEntries(failed.map((field) => [field, field === "address" || field === "terms" ? text.live.errors[field] : text.errors[field]])));
    if (failed.length > 0) { document.getElementById(failed[0])?.focus(); return; }
    setBusy(true);
    try {
      if (await act()) setStep(flow[position + 1]);
    } finally {
      setBusy(false);
    }
  };
  const shown = amounts ?? {
    totalMinor: offer.priceMinor, advanceMinor: offer.estimatedAdvanceMinor,
    balanceMinor: remainingMinor(offer.priceMinor, offer.estimatedAdvanceMinor),
  };
  const codeLabel = isLive ? text.live.code : text.code;

  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-[960px] px-4 py-12 md:px-8">
      <h1 className="text-3xl font-semibold">{text.title}</h1>
      <p role="note" className="mt-2 rounded-md border border-warning p-3 text-sm">{isLive ? text.live.preview : text.preview}</p>
      {customer && <p className="mt-2 text-sm">{text.live.signedIn}</p>}
      <ol aria-label={text.progress} className="mt-6 flex flex-wrap gap-2 text-sm">
        {flow.map((index) => (
          <li key={STEPS[index]} aria-current={index === step ? "step" : undefined}
            className={`rounded-full border px-3 py-1 ${index === step ? "border-primary font-semibold text-primary" : "border-border text-muted"}`}>
            {text.steps[STEPS[index]]}
          </li>
        ))}
      </ol>
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_300px]">
        <form noValidate onSubmit={submit} aria-labelledby="step-title" aria-busy={busy} className="space-y-4">
          <p className="text-sm text-muted">{formatText(text.stepOf, { step: numbers.format(position + 1), count: numbers.format(flow.length) })}</p>
          <h2 id="step-title" ref={heading} tabIndex={-1} className="text-2xl font-semibold">{text.steps[STEPS[step]]}</h2>
          {failure && <p role="alert" className="rounded-md border border-danger p-3 text-sm text-danger">{text.live.errors[failure]}</p>}
          {step === 0 && (dates.length === 0 ? <p role="alert">{text.noDates}</p> : <>
            <Select id="date" label={text.date} {...bind("date")}>
              <option value="">{text.chooseDate}</option>
              {dates.map((date) => <option key={date} value={date}>{day(date)}</option>)}
            </Select>
            {isLive && <Select id="eventType" label={text.live.eventType} {...bind("eventType")}>
              {EVENT_TYPES.map((type) => <option key={type} value={type}>{text.live.eventTypes[type]}</option>)}
            </Select>}
            <Input id="notes" label={text.notes} {...bind("notes")} />
          </>)}
          {step === 1 && <>
            <Input id="name" label={text.name} autoComplete="name" {...bind("name")} />
            <Input id="email" label={text.email} type="email" autoComplete="email" {...bind("email")} />
            <Input id="phone" label={text.phone} type="tel" autoComplete="tel" hint={text.phoneHint} {...bind("phone")} />
            {isLive && <Input id="address" label={text.live.address} autoComplete="street-address" {...bind("address")} />}
          </>}
          {step === 2 && <>
            <p>{formatText(isLive ? text.live.codeSent : text.codeSent, { email: values.email })}</p>
            <Input id="code" label={codeLabel} inputMode="numeric" autoComplete="one-time-code" maxLength={codeLength}
              hint={isLive ? text.live.codeHint : text.codeHint} {...bind("code")} />
          </>}
          {step === 3 && isLive && (
            <div>
              <label className="flex min-h-11 items-start gap-3">
                <input id="terms" type="checkbox" checked={values.terms} aria-invalid={Boolean(errors.terms)}
                  aria-describedby={errors.terms ? "terms-error" : undefined}
                  onChange={(event) => setValues({ ...values, terms: event.target.checked })} className="mt-1 h-5 w-5" />
                <span>{text.live.terms} <Link href="/terms" className="underline">{text.live.termsLink}</Link></span>
              </label>
              {errors.terms && <p id="terms-error" role="alert" className="text-sm text-danger">{errors.terms}</p>}
            </div>
          )}
          {step === 4 && <div role="status">
            <p className="text-xl font-semibold">{isLive ? text.live.doneTitle : text.doneTitle}</p>
            <p className="mt-2">{isLive ? text.live.doneBody : text.doneBody}</p>
            <p className="mt-2">{isLive ? text.live.reference : text.reference}: <strong>{reference}</strong></p>
            {customer
              ? <Link href="/dashboard/bookings" className="mt-4 inline-flex min-h-11 items-center text-primary underline">{text.live.myBookings}</Link>
              : <Link href="/booking/track" className="mt-4 inline-flex min-h-11 items-center text-primary underline">{text.track}</Link>}
          </div>}
          {step < 4 && (
            <div className="flex flex-wrap gap-3">
              {step > 0 && !(isLive && !customer && step === 3) && <Button variant="secondary" disabled={busy} onClick={() => { setErrors({}); setFailure(null); setStep(flow[position - 1]); }}>{text.back}</Button>}
              {!(step === 0 && dates.length === 0) &&
                <Button type="submit" disabled={!hydrated || busy}>
                  {step === 2 ? text.verifyButton : step === 3 ? (isLive ? text.live.pay : text.pay) : text.continue}
                </Button>}
            </div>
          )}
        </form>
        <Card className="h-fit space-y-2" aria-label={text.steps.review}>
          <p><span className="text-muted">{text.service}:</span> {offer.title}</p>
          <p><span className="text-muted">{text.worker}:</span> {worker.displayName}</p>
          {values.date && step > 0 && <p><span className="text-muted">{text.date}:</span> {day(values.date)}</p>}
          <p><span className="text-muted">{text.price}:</span> {formatBDT(shown.totalMinor, locale)}</p>
          <p className="font-semibold text-primary">{amounts ? text.live.advanceQuoted : text.advance}: {formatBDT(shown.advanceMinor, locale)}</p>
          <p><span className="text-muted">{text.remaining}:</span> {formatBDT(shown.balanceMinor, locale)}</p>
        </Card>
      </div>
    </main>
  );
}
