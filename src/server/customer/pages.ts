import "server-only";
import { buildService } from "@/server/auth";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { loadGuestKeys } from "@/server/guest/crypto";
import { createHistoryService } from "@/server/history/service";
import { sqlHistoryStore } from "@/server/history/store";
import { createProfileService, type Profile } from "@/server/profile/service";
import { sqlProfileStore } from "@/server/profile/store";
import type { LiveBooking } from "@/lib/booking/live-booking";

/**
 * Signed-in customer pages (B06-08): verified Supabase claims plus the live account
 * role, then API-16 / API-24 for that customer only. "unconfigured" keeps the preview.
 */
export type CustomerBooking = {
  id: string; reference: string; status: string; eventDate: string; title: string | null;
  worker: { slug: string; displayName: string }; totalMinor: string; advanceMinor: string;
};
export type CustomerGate = { kind: "unconfigured" } | { kind: "signed_out" } | { kind: "forbidden" } | { kind: "customer"; authUserId: string };

export async function customerGate(): Promise<CustomerGate> {
  const auth = await buildService(process.env.APP_ORIGIN ?? "http://localhost");
  if (!auth) return { kind: "unconfigured" };
  const decision = await auth.require(["customer"]);
  if (decision.ok) return { kind: "customer", authUserId: decision.actor.authUserId };
  return decision.code === "AUTH_REQUIRED" ? { kind: "signed_out" } : { kind: "forbidden" };
}

export async function loadCustomerBookings(authUserId: string, cursor?: string) {
  const read = getReadExecutor();
  if (!read) return null;
  const service = createHistoryService(sqlHistoryStore(read, getMutateExecutor()), loadGuestKeys(process.env));
  const outcome = await service.list(authUserId, { limit: "20", ...(cursor ? { cursor } : {}) });
  return outcome.status === 200 ? (outcome.body as { items: CustomerBooking[]; nextCursor: string | null }) : null;
}

export async function loadCustomerProfile(authUserId: string): Promise<Profile | null> {
  const read = getReadExecutor();
  if (!read) return null;
  const outcome = await createProfileService(sqlProfileStore(read, getMutateExecutor())).get(authUserId);
  return outcome.status === 200 ? (outcome.body as Profile) : null;
}

/** Live account pages need Supabase Auth and the read pool; otherwise the preview stays. */
export function authConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && getReadExecutor());
}

/** API-17 for one of this customer's bookings (ownership enforced in the DB); null when not theirs. */
export async function loadCustomerBooking(authUserId: string, bookingId: string): Promise<LiveBooking | null> {
  const read = getReadExecutor();
  if (!read) return null;
  const service = createHistoryService(sqlHistoryStore(read, getMutateExecutor()), loadGuestKeys(process.env));
  const outcome = await service.detail(bookingId, { authUserId, grantDigest: null });
  return outcome.status === 200 ? (outcome.body as LiveBooking) : null;
}
