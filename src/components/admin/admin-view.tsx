"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { formatBDT } from "@/lib/format/bdt";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { demoAdminRows } from "@/lib/mocks/admin";
import type { AdminRow, AdminScreen } from "@/lib/types/admin-preview";

export function AdminView({ locale, screen }: { locale: Locale; screen: AdminScreen }) {
  const t = getMessages(locale).adminDashboard;
  const [selected, setSelected] = useState<{ action: keyof typeof t.actions; id: string } | null>(null);
  const sections = ["overview", "workers", "catalog", "bookings", "payments", "reviews", "audit"] as const;
  const rows = screen === "overview" ? [] : demoAdminRows[screen];
  const actions = (row: AdminRow) => (
    <div className="flex flex-wrap gap-2">
      {(screen === "payments" ? ["recheck", "refund", "resolve"] as const : ["review"] as const).map((action) => (
        <Button key={action} variant="secondary" aria-label={`${t.actions[action]}: ${row.id}`} onClick={() => setSelected({ action, id: row.id })}>{t.actions[action]}</Button>
      ))}
    </div>
  );
  const detail = (row: AdminRow) => <><p>{row.reason ? t.reasons[row.reason] : row.title[locale]}</p>
    {row.amountMinor && <p className="mt-1 text-muted">{t.amount}: {formatBDT(row.amountMinor, locale)}</p>}</>;
  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 md:px-8">
      <p className="rounded-md border border-control-border bg-surface p-4 text-sm">{t.preview}</p>
      <nav aria-label={t.navigation} className="flex flex-wrap gap-2">
        {sections.map((key) => <Link key={key} href={key === "overview" ? "/admin" : `/admin/${key}`} aria-current={key === screen ? "page" : undefined}
          className="inline-flex min-h-11 items-center rounded-sm border border-control-border px-3 underline">{t.titles[key]}</Link>)}
      </nav>
      <h1 className="text-3xl font-semibold">{t.titles[screen]}</h1>
      {screen === "overview" ? <>
        <p>{t.statsNote}</p>
        <div className="grid gap-4 sm:grid-cols-3">{(["workers", "bookings", "payments"] as const).map((key) => <Card key={key}>
          <h2 className="text-lg font-semibold">{t.titles[key]}</h2><p className="text-3xl tabular-nums">{new Intl.NumberFormat(locale).format(demoAdminRows[key].length)}</p>
        </Card>)}</div>
      </> : rows.length === 0 ? <EmptyState id="admin-empty" locale={locale} title={getMessages(locale).states.empty} description={getMessages(locale).states.emptyHint} /> : <>
        <div className="hidden md:block"><table className="w-full table-fixed border-collapse text-left">
          <caption className="pb-3 text-left text-sm text-muted">{t.records}</caption>
          <thead><tr>{[t.reference, t.details, t.status, t.action].map((label) => <th key={label} scope="col" className="border-b border-control-border p-3">{label}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}>
            <th scope="row" className="break-words border-b border-border p-3">{row.id}</th>
            <td className="break-words border-b border-border p-3">{detail(row)}</td>
            <td className="border-b border-border p-3">{t.statuses[row.status]}</td>
            <td className="border-b border-border p-3">{screen !== "audit" && actions(row)}</td>
          </tr>)}</tbody>
        </table></div>
        <ul className="space-y-4 md:hidden" aria-label={t.records}>{rows.map((row) => <li key={row.id}><Card>
          <h2 className="text-lg font-semibold">{row.id}</h2><dl className="my-3 space-y-2">
            <dt className="font-medium">{t.details}</dt><dd>{detail(row)}</dd><dt className="font-medium">{t.status}</dt><dd>{t.statuses[row.status]}</dd>
          </dl>{screen !== "audit" && actions(row)}
        </Card></li>)}</ul>
      </>}
      <Modal id="admin-preview-action" open={selected !== null} title={selected ? `${t.actions[selected.action]}: ${selected.id}` : t.confirm}
        description={t.unavailable} closeLabel={t.close} onDismiss={() => setSelected(null)}><p>{t.noChange}</p></Modal>
    </main>
  );
}
