"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { dateOffset, demoJobs, demoWorker, mockWorkerCalendar, previewCalendarAction } from "@/lib/mocks/worker-dashboard";
import type { WorkerScreen } from "@/lib/types/worker-dashboard";

export function WorkerView({ locale, screen, today, jobId }: { locale: Locale; screen: WorkerScreen; today: string; jobId?: string }) {
  const t = getMessages(locale).workerDashboard;
  const jobs: ReadonlyArray<(typeof demoJobs)[number]> = demoJobs;
  const [days, setDays] = useState(() => mockWorkerCalendar(today).dates);
  const [date, setDate] = useState(dateOffset(today, 1));
  const [name, setName] = useState(demoWorker.name[locale]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const day = days.find((item) => item.date === date);
  const action = previewCalendarAction(day, today);
  const job = demoJobs.find((item) => item.id === jobId);
  const nav = ["dashboard", "jobs", "calendar", "profile"] as const;
  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 md:px-8">
      <p className="rounded-md border border-control-border bg-surface p-4 text-sm">{t.preview}</p>
      <nav aria-label={t.navigation} className="flex flex-wrap gap-2">
        {nav.map((key) => <Link key={key} href={`/worker/${key}`} aria-current={screen === key || screen === "job" && key === "jobs" ? "page" : undefined}
          className="inline-flex min-h-11 items-center rounded-sm border border-control-border px-4 underline">{t.titles[key]}</Link>)}
      </nav>
      <h1 className="text-3xl font-semibold">{t.titles[screen]}</h1>
      {screen === "dashboard" && <Card><h2 className="text-xl font-semibold">{demoWorker.name[locale]}</h2><p>{t.overview}</p></Card>}
      {(screen === "dashboard" || screen === "jobs") && (jobs.length === 0 ? <EmptyState id="worker-empty" locale={locale} title={getMessages(locale).states.empty} description={getMessages(locale).states.emptyHint} /> : <ul className="grid gap-4 md:grid-cols-2">
        {demoJobs.map((item) => <li key={item.id}><Card>
          <h2 className="text-lg font-semibold"><Link className="inline-flex min-h-11 items-center underline" href={`/worker/jobs/${item.id}`}>{item.name[locale]}</Link></h2>
          <time dateTime={item.date}>{item.date}</time><p>{t.statuses[item.status]}</p>
        </Card></li>)}
      </ul>)}
      {screen === "job" && (job ? <Card><h2 className="text-xl font-semibold">{job.name[locale]}</h2>
        <dl className="mt-4 space-y-2"><dt>{t.date}</dt><dd><time dateTime={job.date}>{job.date}</time></dd><dt>{t.status}</dt><dd>{t.statuses[job.status]}</dd></dl>
        <p className="mt-4 text-muted">{t.noContacts}</p></Card> : <p>{t.notFound}</p>)}
      {screen === "calendar" && <Card className="max-w-xl space-y-4">
        <p>{t.calendarHelp}</p>
        <DatePicker id="worker-date" label={t.date} value={date} min={today} max={dateOffset(today, 90)} onChange={(event) => { setDate(event.target.value); setMessage(""); }} />
        <p>{t.status}: {day ? t.kinds[day.kind] : t.locked}</p>
        <Button disabled={!action} onClick={() => {
          if (!action) return;
          setDays((current) => current.map((item) => item.date !== date ? item : {
            ...item, kind: action === "block_date" ? "blocked" : "open", allowedActions: action === "block_date" ? ["unblock_date"] : ["block_date"],
          }));
          setMessage(t.localChange);
        }}>{action ? t.actions[action] : t.locked}</Button>
      </Card>}
      {screen === "profile" && <Card className="max-w-xl">
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault(); setMessage("");
          if (name.trim().length < 2) { setError(t.invalidName); nameRef.current?.focus(); return; }
          setError(""); setMessage(t.noSave);
        }}>
          <Input ref={nameRef} id="worker-name" label={t.name} value={name} required maxLength={150} error={error} onChange={(event) => setName(event.target.value)} />
          <Input id="worker-email" label={t.email} value={demoWorker.email} readOnly />
          <Button type="submit">{t.submit}</Button>
        </form>
      </Card>}
      <p role="status" aria-live="polite">{message}</p>
    </main>
  );
}
