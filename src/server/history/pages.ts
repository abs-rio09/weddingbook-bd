import "server-only";
import { cookies } from "next/headers";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { GuestConfigError, loadGuestKeys, tokenDigest } from "@/server/guest/crypto";
import { GUEST_COOKIE } from "@/server/guest/service";
import { sqlGuestStore } from "@/server/guest/store";
import { createHistoryService } from "@/server/history/service";
import { sqlHistoryStore } from "@/server/history/store";
import type { LiveBooking } from "@/lib/booking/live-booking";

/**
 * /booking/result (B06-08): the gateway return URL carries nothing we trust, so the page
 * shows the booking bound to this browser's guest grant (booking scope, API-66) through
 * API-17 with the embedded API-20 summary. "unconfigured" keeps the fictional preview.
 */
export type GuestResult = { kind: "unconfigured" } | { kind: "none" } | { kind: "booking"; booking: LiveBooking };

export async function loadGuestResult(): Promise<GuestResult> {
  const read = getReadExecutor();
  const mutate = getMutateExecutor();
  let keys;
  try {
    keys = loadGuestKeys(process.env);
  } catch (error) {
    if (error instanceof GuestConfigError) return { kind: "unconfigured" };
    throw error;
  }
  if (!read || !mutate) return { kind: "unconfigured" };
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  if (!token) return { kind: "none" };
  const grantDigest = tokenDigest(token);
  const session = await sqlGuestStore(read, mutate).session(grantDigest);
  if (!session || session.scope !== "booking") return { kind: "none" };
  const outcome = await createHistoryService(sqlHistoryStore(read, mutate), keys)
    .detail(session.bookingId, { authUserId: null, grantDigest });
  return outcome.status === 200 ? { kind: "booking", booking: outcome.body as LiveBooking } : { kind: "none" };
}
