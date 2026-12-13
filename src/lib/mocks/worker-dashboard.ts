import type { WorkerCalendar, WorkerDay } from "@/lib/types/worker-dashboard";

export const demoWorker = {
  id: "00000000-0000-4000-8000-000000000901",
  name: { en: "Demo Photographer", bn: "নমুনা ফটোগ্রাফার" },
  email: "worker@example.invalid",
};
export const demoJobs = [
  { id: "demo-01", date: "2027-02-12", status: "confirmed", name: { en: "Demo wedding photography", bn: "নমুনা বিয়ের ফটোগ্রাফি" } },
  { id: "demo-02", date: "2027-02-20", status: "cancellation_requested", name: { en: "Demo event photography", bn: "নমুনা অনুষ্ঠানের ফটোগ্রাফি" } },
] as const;
export function dateOffset(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}
export function mockWorkerCalendar(today: string): WorkerCalendar {
  return { workerId: demoWorker.id, dates: Array.from({ length: 90 }, (_, index) => {
    const kind = (["open", "blocked", "held", "reserved"] as const)[index % 4];
    return { date: dateOffset(today, index + 1), kind,
      allowedActions: kind === "open" ? ["block_date"] : kind === "blocked" ? ["unblock_date"] : [] };
  }) };
}
/** Preview eligibility only; the real API must independently recheck permissions. */
export function previewCalendarAction(day: WorkerDay | undefined, today: string) {
  if (!day || day.date < today || day.date > dateOffset(today, 90)) return undefined;
  if (day.kind === "open" && day.allowedActions.includes("block_date")) return "block_date";
  if (day.kind === "blocked" && day.allowedActions.includes("unblock_date")) return "unblock_date";
  return undefined;
}
