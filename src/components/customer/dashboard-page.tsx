import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountPage } from "@/components/account/account-screen";
import { LiveBookingPanel } from "@/components/booking/live-result";
import { CustomerBookings } from "@/components/customer/customer-bookings";
import { CustomerProfileForm } from "@/components/customer/customer-profile-form";
import { CustomerShell } from "@/components/customer/customer-shell";
import { Card } from "@/components/ui/card";
import { getMessages } from "@/lib/i18n/locale";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { customerGate, loadCustomerBooking, loadCustomerBookings, loadCustomerProfile } from "@/server/customer/pages";

type Screen = "bookings" | "booking" | "profile";

async function Content({ screen, cursor, bookingId }: { screen: Screen; cursor?: string; bookingId?: string }) {
  await connection();
  const gate = await customerGate();
  if (gate.kind === "unconfigured") return <AccountPage screen={screen === "profile" ? "profile" : "bookings"} />;
  if (gate.kind === "signed_out") redirect("/login");
  const locale = await getRequestLocale();
  const t = getMessages(locale).customer;
  if (gate.kind === "forbidden") {
    return <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-3xl px-4 py-8"><Card><p>{t.staffOnly}</p></Card></main>;
  }
  if (screen === "bookings") {
    const page = await loadCustomerBookings(gate.authUserId, cursor);
    return (
      <CustomerShell locale={locale} current="bookings">
        {page ? <CustomerBookings locale={locale} items={page.items} nextCursor={page.nextCursor} /> : <p role="alert">{t.errors.unavailable}</p>}
      </CustomerShell>
    );
  }
  if (screen === "booking") {
    const booking = bookingId ? await loadCustomerBooking(gate.authUserId, bookingId) : null;
    return (
      <CustomerShell locale={locale} current="bookings">
        {booking
          ? <LiveBookingPanel locale={locale} booking={booking} actor={{ mode: "customer" }} preCsrf={null} />
          : <p role="alert">{t.notFound}</p>}
        <Link href="/dashboard/bookings" className="inline-flex min-h-11 items-center underline">{t.back}</Link>
      </CustomerShell>
    );
  }
  const profile = await loadCustomerProfile(gate.authUserId);
  return (
    <CustomerShell locale={locale} current="profile">
      {profile ? <CustomerProfileForm locale={locale} profile={profile} /> : <p role="alert">{t.errors.unavailable}</p>}
    </CustomerShell>
  );
}

/** Signed-in customer pages: verified session + live customer role, else sign-in. Preview when auth is not configured. */
export function DashboardPage({ screen, cursor, bookingId }: { screen: Screen; cursor?: string; bookingId?: string }) {
  return <Suspense fallback={null}><Content screen={screen} cursor={cursor} bookingId={bookingId} /></Suspense>;
}
