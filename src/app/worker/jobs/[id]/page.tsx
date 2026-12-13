import { WorkerPage } from "@/components/dashboard/worker-screen";
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <WorkerPage screen="job" params={params} />;
}
