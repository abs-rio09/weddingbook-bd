import { describe, expect, it, vi } from "vitest";
import { isEmailAddress, PHONE, postJson, safeNext } from "@/lib/customer/account-api";

describe("customer account client helpers", () => {
  it("keeps only same-origin paths from the login answer", () => {
    expect(safeNext("/worker/dashboard")).toBe("/worker/dashboard");
    expect(safeNext("/auth/mfa")).toBe("/auth/mfa");
    for (const bad of ["//evil.example", "https://evil.example/", "/a?x=1", "/a\\b", "", null, 42, undefined]) {
      expect(safeNext(bad)).toBe("/dashboard/bookings");
    }
  });

  it("validates email and phone shapes", () => {
    expect(isEmailAddress(" a@b.co ")).toBe(true);
    expect(isEmailAddress("a@b")).toBe(false);
    expect(isEmailAddress(`${"a".repeat(250)}@b.co`)).toBe(false);
    expect(PHONE.test("+8801712345678")).toBe(true);
    expect(PHONE.test("0171-234")).toBe(false);
  });

  it("returns data, error codes and network failures without throwing", async () => {
    const ok = vi.fn(async () => new Response(JSON.stringify({ data: { next: "/x" } }), { status: 200 }));
    expect(await postJson("/p", { a: 1 }, "PATCH", ok)).toEqual({ ok: true, status: 200, data: { next: "/x" } });
    expect(ok).toHaveBeenCalledWith("/p", expect.objectContaining({ method: "PATCH", credentials: "same-origin", body: '{"a":1}' }));
    const empty = vi.fn(async () => new Response(null, { status: 204 }));
    expect(await postJson("/p", {}, "POST", empty)).toEqual({ ok: true, status: 204, data: null });
    const err = vi.fn(async () => new Response(JSON.stringify({ error: { code: "PROFILE_CHANGED" } }), { status: 409 }));
    expect(await postJson("/p", {}, "POST", err)).toEqual({ ok: false, status: 409, code: "PROFILE_CHANGED" });
    const down = vi.fn(async () => { throw new TypeError("offline"); });
    expect(await postJson("/p", {}, "POST", down)).toEqual({ ok: false, status: 0, code: null });
  });
});
