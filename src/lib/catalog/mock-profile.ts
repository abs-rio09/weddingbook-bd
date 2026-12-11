import { getMessages } from "@/lib/i18n/locale";
import { mockAvailability, mockReviewsPage, mockWorkerDetail, mockWorkersPage } from "@/lib/mocks/catalog";
import type { Availability, ReviewsPage, WorkerPublic } from "@/lib/types/catalog";

export type MockProfile = { worker: WorkerPublic; availability: Availability; reviews: ReviewsPage };

/** Fictional profile lookup. Only the detail mock has dates; others get none (never invented). */
export function findMockProfile(slug: string): MockProfile | null {
  if (slug === mockWorkerDetail.slug) return { worker: mockWorkerDetail, availability: mockAvailability, reviews: mockReviewsPage };
  const card = mockWorkersPage.items.find((item) => item.slug === slug);
  if (!card) return null;
  return {
    worker: { ...card, bio: getMessages("en").profile.demoBio, media: [] },
    availability: { dates: [] },
    reviews: { items: [], nextCursor: null },
  };
}
