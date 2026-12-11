import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorkerProfileView } from "@/components/workers/worker-profile-view";
import { findMockProfile } from "@/lib/catalog/mock-profile";
import { getRequestLocale } from "@/lib/i18n/request-locale";

export async function generateMetadata({ params }: PageProps<"/workers/[slug]">): Promise<Metadata> {
  const profile = findMockProfile((await params).slug);
  return { title: profile?.worker.displayName ?? "Not found" };
}

export default async function WorkerProfilePage({ params }: PageProps<"/workers/[slug]">) {
  const [locale, { slug }] = await Promise.all([getRequestLocale(), params]);
  const profile = findMockProfile(slug);
  if (!profile) notFound();
  return <WorkerProfileView locale={locale} profile={profile} />;
}
