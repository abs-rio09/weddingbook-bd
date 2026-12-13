import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { WorkerProfileView } from "@/components/workers/worker-profile-view";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { loadWorkerProfile } from "@/server/catalog/pages";

export async function generateMetadata({ params }: PageProps<"/workers/[slug]">): Promise<Metadata> {
  await connection();
  const profile = await loadWorkerProfile((await params).slug, new Date());
  return { title: profile?.worker.displayName ?? "Not found" };
}

// Live worker detail, 90-day availability and reviews (API-03/04/63), or the fictional mock.
export default async function WorkerProfilePage({ params }: PageProps<"/workers/[slug]">) {
  const [locale, { slug }] = await Promise.all([getRequestLocale(), params]);
  await connection();
  const profile = await loadWorkerProfile(slug, new Date());
  if (!profile) notFound();
  return <WorkerProfileView locale={locale} profile={profile} />;
}
