import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardPage } from "@/components/customer/dashboard-page";

export const metadata: Metadata = { title: "Booking", robots: { index: false } };

async function WithId({ params }: PageProps<"/dashboard/bookings/[id]">) {
  const { id } = await params;
  return <DashboardPage screen="booking" bookingId={id} />;
}
/** One booking of the signed-in customer: status, pay/retry and cancel (API-17/19/18). */
export default function Page(props: PageProps<"/dashboard/bookings/[id]">) {
  return <Suspense fallback={null}><WithId {...props} /></Suspense>;
}
