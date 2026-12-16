import { Suspense } from "react";
import { DashboardPage } from "@/components/customer/dashboard-page";

async function WithCursor({ searchParams }: PageProps<"/dashboard/bookings">) {
  const cursor = (await searchParams).cursor;
  return <DashboardPage screen="bookings" cursor={typeof cursor === "string" ? cursor : undefined} />;
}
export default function Page(props: PageProps<"/dashboard/bookings">) {
  return <Suspense fallback={null}><WithCursor {...props} /></Suspense>;
}
