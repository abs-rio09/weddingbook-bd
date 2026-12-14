"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatBDT } from "@/lib/format/bdt";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import type { PaymentStatus } from "@/lib/types/payment";

export function resultState(payment: PaymentStatus) {
  if (payment.reviewRequired || payment.allocationStatus === "allocated" && payment.captureStatus !== "validated") return "review";
  if (payment.allocationStatus === "allocated") return "allocated";
  if (payment.captureStatus === "failed" || payment.captureStatus === "expired") return payment.captureStatus;
  return "pending";
}
export function PaymentResultView({ locale, payment }: { locale: Locale; payment: PaymentStatus }) {
  const t = getMessages(locale).result;
  const state = resultState(payment);
  const [notice, setNotice] = useState("");
  const actions = payment.allowedActions.filter((action) => action === "check_status" || state !== "review" && payment.allocationStatus === "none" && (
    action === "retry_payment" ? state === "failed" || state === "expired" : payment.captureStatus === "none"
  ));
  return <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
    <p className="rounded-md border border-control-border bg-surface p-4 text-sm">{t.preview}</p>
    <h1 className="text-3xl font-semibold">{t.title}</h1>
    <Card className="space-y-4">
      <h2 className="text-xl font-semibold">{t.states[state]}</h2>
      <p>{state === "pending" || state === "review" ? t.doNotPay : t.note}</p>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <dt>{t.advance}</dt><dd className="tabular-nums">{formatBDT(payment.verifiedAdvanceMinor, locale)}</dd>
        <dt>{t.outstanding}</dt><dd className="tabular-nums">{formatBDT(payment.outstandingMinor, locale)}</dd>
        <dt>{t.capture}</dt><dd>{t.captureStates[payment.captureStatus]}</dd>
        <dt>{t.refund}</dt><dd>{t.refundStates[payment.refundStatus]}</dd>
      </dl>
      <div className="flex flex-wrap gap-2">{[...new Set(actions)].map((action) => <Button key={action} onClick={() => setNotice(t.unavailable)}>{t.actions[action]}</Button>)}</div>
      <p role="status" aria-live="polite">{notice}</p>
    </Card>
    <section aria-labelledby="attempts-title">
      <h2 id="attempts-title" className="text-xl font-semibold">{t.attempts}</h2>
      {payment.attempts.length === 0 ? <EmptyState id="result-empty" locale={locale} title={getMessages(locale).states.empty} description={getMessages(locale).states.emptyHint} /> : <ul className="mt-3 space-y-2">{payment.attempts.map((attempt) => <li key={attempt.id}>
        <time dateTime={attempt.createdAt}>{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }).format(new Date(attempt.createdAt))}</time>
        {attempt.verifiedAt && <p>{t.checked}: <time dateTime={attempt.verifiedAt}>{new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone: "Asia/Dhaka" }).format(new Date(attempt.verifiedAt))}</time></p>}
      </li>)}</ul>}
    </section>
    <Link className="inline-flex min-h-11 items-center rounded-sm underline" href="/booking/track">{t.track}</Link>
  </main>;
}
