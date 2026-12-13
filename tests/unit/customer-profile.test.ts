import { describe, expect, it, vi } from "vitest";
import { createProfileService, ProfileDbError, type ProfileStore } from "@/server/profile/service";

const profile = { displayName: "Demo Customer", phone: null, updatedAt: "2026-12-01T00:00:00+00:00" };
const AT = "2026-12-01T00:00:00+00:00";
const store = (over: Partial<ProfileStore> = {}): ProfileStore => ({
  get: vi.fn(async () => profile), update: vi.fn(async () => profile), ...over,
});

describe("customer profile (API-24/25)", () => {
  it("reads the own profile", async () => {
    expect(await createProfileService(store()).get("u")).toEqual({ status: 200, body: profile });
  });
  it("updates only displayName and phone, with the expected version", async () => {
    const s = store();
    const svc = createProfileService(s);
    expect((await svc.update("u", { expectedUpdatedAt: AT, displayName: " New Name " })).status).toBe(200);
    expect(s.update).toHaveBeenLastCalledWith("u", AT, "New Name", null, false);
    await svc.update("u", { expectedUpdatedAt: AT, phone: null });
    expect(s.update).toHaveBeenLastCalledWith("u", AT, null, null, true);
    await svc.update("u", { expectedUpdatedAt: AT, phone: "+8801000000001" });
    expect(s.update).toHaveBeenLastCalledWith("u", AT, null, "+8801000000001", false);
  });
  it("refuses email, role, empty and malformed changes", async () => {
    const svc = createProfileService(store());
    for (const body of [{ expectedUpdatedAt: AT }, { displayName: "x" }, { expectedUpdatedAt: AT, email: "a@b.c" },
      { expectedUpdatedAt: AT, role: "admin" }, { expectedUpdatedAt: AT, phone: "01-23" },
      { expectedUpdatedAt: AT, displayName: "x".repeat(101) }, { expectedUpdatedAt: "yesterday", displayName: "x" }]) {
      expect((await svc.update("u", body)).code).toBe("INVALID_INPUT");
    }
  });
  it("maps a stale version and a non-customer", async () => {
    const stale = createProfileService(store({ update: async () => { throw new ProfileDbError("WB409"); } }));
    expect((await stale.update("u", { expectedUpdatedAt: AT, displayName: "x" })).code).toBe("PROFILE_CHANGED");
    const other = createProfileService(store({ get: async () => { throw new ProfileDbError("42501"); } }));
    expect((await other.get("u")).code).toBe("FORBIDDEN");
  });
});
