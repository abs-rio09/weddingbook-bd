import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { WorkerView } from "./worker-view";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { demoJobs } from "@/lib/mocks/worker-dashboard";
import type { WorkerScreen } from "@/lib/types/worker-dashboard";

type Props = { screen: WorkerScreen; params?: Promise<{ id: string }> };
async function Content({ screen, params }: Props) {
  const locale = await getRequestLocale();
  const jobId = params ? (await params).id : undefined;
  if (screen === "job" && !demoJobs.some((job) => job.id === jobId)) notFound();
  // The current day must be evaluated at request time with cacheComponents enabled.
  await connection();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return <WorkerView locale={locale} screen={screen} today={today} jobId={jobId} />;
}
export function WorkerPage(props: Props) {
  return <Suspense fallback={null}><Content {...props} /></Suspense>;
}
