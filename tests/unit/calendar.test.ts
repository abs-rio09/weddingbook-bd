import { describe, expect, it, vi } from "vitest";
import type { Actor } from "@/server/auth/actor";
import { CalendarDbError, createCalendarService, type CalendarStore } from "@/server/calendar/service";

const WORKER = "66666666-6666-4666-8666-666666666666";
const actor: Actor = { authUserId: "11111111-1111-4111-8111-111111111111", accountId: "22222222-2222-4222-8222-222222222222",
  role: "worker", status: "active", aal: "aal1" };
const own = { actor, workerId: null };
const admin = { actor: { ...actor, role: "admin" as const, aal: "aal2" as const }, workerId: WORKER };
const KEY = "block-2027-02-01-abcdef";

function store(over: Partial<CalendarStore> = {}): CalendarStore {
  return {
    read: vi.fn(async () => ({ workerId: WORKER, dates: [] })),
    block: vi.fn(async (_u, _w, date) => ({ date, kind: "blocked" as const, allowedActions: ["unblock_date" as const] })),
    unblock: vi.fn(async () => undefined),
    ...over,
  };
}

describe("calendar service", () => {
  it("reads with a valid range and passes only the verified identity", async () => {
    const s = store();
    const out = await createCalendarService(s).read(own, { from: "2027-02-01", to: "2027-02-10" });
    expect(out.status).toBe(200);
    expect(s.read).toHaveBeenCalledWith(actor.authUserId, null, "2027-02-01", "2027-02-10");
    expect((await createCalendarService(s).read(own, { from: "2027-02-31", to: null })).code).toBe("INVALID_INPUT");
  });
  it("needs an Idempotency-Key on the worker PUT, not on the admin PUT", async () => {
    const svc = createCalendarService(store());
    expect((await svc.block(own, "2027-02-01", {}, null)).code).toBe("INVALID_INPUT");
    expect((await svc.block(own, "2027-02-01", {}, "short")).code).toBe("INVALID_INPUT");
    expect((await svc.block(own, "2027-02-01", {}, KEY)).status).toBe(200);
    expect((await svc.block(admin, "2027-02-01", { reason: "ops" }, null)).status).toBe(200);
  });
  it("requires an admin reason and rejects unknown fields", async () => {
    const svc = createCalendarService(store());
    expect((await svc.block(admin, "2027-02-01", {}, null)).code).toBe("INVALID_INPUT");
    expect((await svc.block(admin, "2027-02-01", { reason: "   " }, null)).code).toBe("INVALID_INPUT");
    expect((await svc.unblock(admin, "2027-02-01", {})).code).toBe("INVALID_INPUT");
    expect((await svc.block(own, "2027-02-01", { reason: "x", kind: "open" }, KEY)).code).toBe("INVALID_INPUT");
    expect((await svc.unblock(own, "2027-02-01", { reason: "x" })).code).toBe("INVALID_INPUT");
  });
  it("hides malformed worker ids as not found", async () => {
    const svc = createCalendarService(store());
    expect((await svc.read({ ...admin, workerId: "../x" }, { from: "2027-02-01", to: "2027-02-01" })).code).toBe("NOT_FOUND");
  });
  it("maps database refusals to the API envelope", async () => {
    const cases: [string, number, string][] = [
      ["42501", 403, "FORBIDDEN"], ["P0002", 404, "NOT_FOUND"], ["WB409", 409, "DATE_UNAVAILABLE"],
      ["WB422", 422, "INVALID_STATE"], ["22023", 400, "INVALID_INPUT"],
    ];
    for (const [state, status, code] of cases) {
      const svc = createCalendarService(store({ block: async () => { throw new CalendarDbError(state); } }));
      expect(await svc.block(own, "2027-02-01", {}, KEY)).toEqual({ status, code });
    }
    const boom = createCalendarService(store({ unblock: async () => { throw new Error("db down"); } }));
    await expect(boom.unblock(own, "2027-02-01", {})).rejects.toThrow("db down");
  });
  it("unblock answers 204", async () => {
    expect(await createCalendarService(store()).unblock(own, "2027-02-01", undefined)).toEqual({ status: 204 });
  });
});
