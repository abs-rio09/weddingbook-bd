import Link from "next/link";
import { Card } from "@/components/ui/card";
import { formatBDT } from "@/lib/format/bdt";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import type { CustomerBooking } from "@/server/customer/pages";

type Props = { locale: Locale; items: readonly CustomerBooking[]; nextCursor: string | null };

/** API-16 list for the signed-in customer; older pages follow the opaque cursor. */
export function CustomerBookings({ locale, items, nextCursor }: Props) {
  const t = getMessages(locale).customer;
  const day = (iso: string) => new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" })
    .format(new Date(`${iso}T12:00:00+06:00`));
  const status = (s: string) => (t.statuses as Record<string, string>)[s] ?? s;
  return (
    <>
      {items.length === 0 ? (
        <Card className="space-y-3">
          <p>{t.empty}</p>
          <Link href="/workers" className="inline-flex min-h-11 items-center text-primary underline">{t.browse}</Link>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((b) => (
            <li key={b.id}>
              <Card>
                <h2 className="text-xl font-semibold">{b.title ?? b.worker.displayName}</h2>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                  <dt className="text-muted">{t.booking.reference}</dt><dd className="break-words">{b.reference}</dd>
                  <dt className="text-muted">{t.booking.date}</dt><dd><time dateTime={b.eventDate}>{day(b.eventDate)}</time></dd>
                  <dt className="text-muted">{t.booking.status}</dt><dd>{status(b.status)}</dd>
                  <dt className="text-muted">{t.booking.worker}</dt><dd><Link href={`/workers/${encodeURIComponent(b.worker.slug)}`} className="underline">{b.worker.displayName}</Link></dd>
                  <dt className="text-muted">{t.booking.total}</dt><dd>{formatBDT(b.totalMinor, locale)}</dd>
                  <dt className="text-muted">{t.booking.advance}</dt><dd>{formatBDT(b.advanceMinor, locale)}</dd>
                </dl>
                <Link href={`/dashboard/bookings/${encodeURIComponent(b.id)}`} aria-label={`${t.details}: ${b.reference}`}
                  className="mt-3 inline-flex min-h-11 items-center text-primary underline">{t.details}</Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {nextCursor && <Link href={`/dashboard/bookings?cursor=${encodeURIComponent(nextCursor)}`} className="inline-flex min-h-11 items-center underline">{t.more}</Link>}
      <p className="text-sm text-muted">{t.guestNote} <Link href="/booking/track" className="underline">{getMessages(locale).tracking.title}</Link></p>
    </>
  );
}
