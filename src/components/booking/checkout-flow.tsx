"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { isBdMobile, isEmail, PREVIEW_CODE, remainingMinor, type CheckoutContext } from "@/lib/catalog/mock-checkout";
import { formatBDT } from "@/lib/format/bdt";
import { formatText } from "@/lib/i18n/catalog-tools";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { useHydrated } from "@/lib/use-hydrated";

const STEPS = ["event", "guest", "verify", "review", "done"] as const;
type Field = "date" | "name" | "email" | "phone" | "code";

export function CheckoutFlow({ locale, context }: { locale: Locale; context: CheckoutContext }) {
  const hydrated = useHydrated();
  const text = getMessages(locale).booking;
  const { offer, worker, dates } = context;
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<Field | "notes", string>>({ date: "", notes: "", name: "", email: "", phone: "", code: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => { if (moved.current) heading.current?.focus(); moved.current = true; }, [step]);

  const numbers = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const day = (iso: string) => new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", { dateStyle: "full", timeZone: "Asia/Dhaka" })
    .format(new Date(`${iso}T12:00:00+06:00`));
  const bind = (field: Field | "notes") => ({
    name: field, value: values[field], error: field === "notes" ? undefined : errors[field],
    onChange: (event: { target: { value: string } }) => setValues({ ...values, [field]: event.target.value }),
  });
  const checks: Record<number, Partial<Record<Field, boolean>>> = {
    0: { date: dates.includes(values.date) },
    1: { name: values.name.trim().length > 0, email: isEmail(values.email), phone: isBdMobile(values.phone) },
    2: { code: values.code.trim() === PREVIEW_CODE },
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const failed = Object.entries(checks[step] ?? {}).filter(([, ok]) => !ok).map(([field]) => field as Field);
    setErrors(Object.fromEntries(failed.map((field) => [field, text.errors[field]])));
    if (failed.length === 0) setStep(step + 1);
    else document.getElementById(failed[0])?.focus();
  };
  const reference = `WB-DEMO-${offer.id.slice(0, 4).toUpperCase()}`;

  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-[960px] px-4 py-12 md:px-8">
      <h1 className="text-3xl font-semibold">{text.title}</h1>
      <p role="note" className="mt-2 rounded-md border border-warning p-3 text-sm">{text.preview}</p>
      <ol aria-label={text.progress} className="mt-6 flex flex-wrap gap-2 text-sm">
        {STEPS.map((key, index) => (
          <li key={key} aria-current={index === step ? "step" : undefined}
            className={`rounded-full border px-3 py-1 ${index === step ? "border-primary font-semibold text-primary" : "border-border text-muted"}`}>
            {text.steps[key]}
          </li>
        ))}
      </ol>
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_300px]">
        <form noValidate onSubmit={submit} aria-labelledby="step-title" className="space-y-4">
          <p className="text-sm text-muted">{formatText(text.stepOf, { step: numbers.format(step + 1), count: numbers.format(STEPS.length) })}</p>
          <h2 id="step-title" ref={heading} tabIndex={-1} className="text-2xl font-semibold">{text.steps[STEPS[step]]}</h2>
          {step === 0 && (dates.length === 0 ? <p role="alert">{text.noDates}</p> : <>
            <Select id="date" label={text.date} {...bind("date")}>
              <option value="">{text.chooseDate}</option>
              {dates.map((date) => <option key={date} value={date}>{day(date)}</option>)}
            </Select>
            <Input id="notes" label={text.notes} {...bind("notes")} />
          </>)}
          {step === 1 && <>
            <Input id="name" label={text.name} autoComplete="name" {...bind("name")} />
            <Input id="email" label={text.email} type="email" autoComplete="email" {...bind("email")} />
            <Input id="phone" label={text.phone} type="tel" autoComplete="tel" hint={text.phoneHint} {...bind("phone")} />
          </>}
          {step === 2 && <>
            <p>{formatText(text.codeSent, { email: values.email })}</p>
            <Input id="code" label={text.code} inputMode="numeric" autoComplete="one-time-code" maxLength={6} hint={text.codeHint} {...bind("code")} />
          </>}
          {step === 4 && <div role="status">
            <p className="text-xl font-semibold">{text.doneTitle}</p>
            <p className="mt-2">{text.doneBody}</p>
            <p className="mt-2">{text.reference}: <strong>{reference}</strong></p>
            <Link href="/booking/track" className="mt-4 inline-flex min-h-11 items-center text-primary underline">{text.track}</Link>
          </div>}
          {step < 4 && (
            <div className="flex flex-wrap gap-3">
              {step > 0 && <Button variant="secondary" onClick={() => { setErrors({}); setStep(step - 1); }}>{text.back}</Button>}
              {!(step === 0 && dates.length === 0) &&
                <Button type="submit" disabled={!hydrated}>{step === 2 ? text.verifyButton : step === 3 ? text.pay : text.continue}</Button>}
            </div>
          )}
        </form>
        <Card className="h-fit space-y-2" aria-label={text.steps.review}>
          <p><span className="text-muted">{text.service}:</span> {offer.title}</p>
          <p><span className="text-muted">{text.worker}:</span> {worker.displayName}</p>
          {values.date && step > 0 && <p><span className="text-muted">{text.date}:</span> {day(values.date)}</p>}
          <p><span className="text-muted">{text.price}:</span> {formatBDT(offer.priceMinor, locale)}</p>
          <p className="font-semibold text-primary">{text.advance}: {formatBDT(offer.estimatedAdvanceMinor, locale)}</p>
          <p><span className="text-muted">{text.remaining}:</span> {formatBDT(remainingMinor(offer.priceMinor, offer.estimatedAdvanceMinor), locale)}</p>
        </Card>
      </div>
    </main>
  );
}
