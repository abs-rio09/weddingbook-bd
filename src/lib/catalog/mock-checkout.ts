import { findMockProfile } from "@/lib/catalog/mock-profile";
import { mockWorkersPage } from "@/lib/mocks/catalog";
import type { PublicOffer, WorkerPublic } from "@/lib/types/catalog";

export type CheckoutContext = { offer: PublicOffer; worker: WorkerPublic; dates: string[] };

/** Fictional lookup of an active offer, its worker and mock available dates. */
export function findMockCheckout(offerId: string): CheckoutContext | null {
  for (const card of mockWorkersPage.items) {
    const offer = card.offers.find((item) => item.id === offerId && item.active);
    const profile = offer && findMockProfile(card.slug);
    if (offer && profile) {
      return { offer, worker: profile.worker, dates: profile.availability.dates.filter((d) => d.available).map((d) => d.date) };
    }
  }
  return null;
}

/** Exact poisha subtraction for the display-only remaining balance. */
export function remainingMinor(priceMinor: string, advanceMinor: string): string {
  const rest = BigInt(priceMinor) - BigInt(advanceMinor);
  if (rest < BigInt(0)) throw new RangeError("Advance exceeds price");
  return rest.toString();
}

export const isBdMobile = (value: string) => /^(?:\+?88)?01[3-9][0-9]{8}$/.test(value.replace(/[\s-]/g, ""));
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.length <= 254;
export const PREVIEW_CODE = "123456";
