import { Badge } from "@/components/ui/badge";
import type { LiveBooking } from "@/lib/booking/live-booking";
import { formatBDT } from "@/lib/format/bdt";
import { getMessages, type Locale } from "@/lib/i18n/locale";

const tones = {
  pending_payment: "warning", confirmed: "success", cancellation_requested: "warning",
  cancelled: "danger", expired: "danger", completed: "neutral",
} as const;

/** Read-only booking card for live track and result pages (masked contact only). */
export function LiveBookingSummary({ locale, booking, headingId }: { locale: Locale; booking: LiveBooking; headingId: string }) {
  const text = getMessages(locale).tracking.live;
  const day = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", { dateStyle: "full", timeZone: "Asia/Dhaka" })
    .format(new Date(`${booking.eventDate}T12:00:00+06:00`));
  const holdExpiry = booking.holdExpiresAt ? new Date(booking.holdExpiresAt) : null;
  const holdExpiryText = holdExpiry && !Number.isNaN(holdExpiry.getTime())
    ? new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", {
      dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka",
    }).format(holdExpiry)
    : null;
  const paid = booking.payment?.verifiedAdvanceMinor ?? "0";
  const outstanding = booking.payment?.outstandingMinor ?? booking.amounts.totalMinor;
  const title = typeof booking.offer.title === "string" ? booking.offer.title : null;
  const city = locale === "bn" && booking.eventCity.nameBn ? booking.eventCity.nameBn : booking.eventCity.nameEn;
  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h2 id={headingId} tabIndex={-1} className="text-xl font-semibold">{booking.reference}</h2>
      <p>{text.status}: <Badge tone={tones[booking.status]}>{text.statuses[booking.status]}</Badge></p>
      {title && <p>{text.service}: {title}</p>}
      <p>{text.worker}: {booking.worker.displayName}</p>
      <p>{text.date}: <time dateTime={booking.eventDate}>{day}</time> · {city}</p>
      {booking.status === "pending_payment" && holdExpiryText && (
        <p>{text.holdExpires}: <time dateTime={booking.holdExpiresAt!}>{holdExpiryText}</time></p>
      )}
      <p>{text.total}: {formatBDT(booking.amounts.totalMinor, locale)}</p>
      <p>{text.paid}: {formatBDT(paid, locale)}</p>
      <p>{text.outstanding}: {formatBDT(outstanding, locale)}</p>
      {booking.contact && <p className="text-sm text-muted">{text.contact}: {booking.contact.name}, {booking.contact.email}, {booking.contact.phone}</p>}
    </section>
  );
}
