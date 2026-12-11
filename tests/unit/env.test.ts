import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseServerEnv } from "@/lib/env";

describe("parseServerEnv", () => {
  it("applies safe local defaults", () => {
    const env = parseServerEnv({ WB_ENV: "local" });
    expect(env).toMatchObject({
      WB_PAYMENT_MODE: "fake",
      WB_MAIL_MODE: "capture",
      WB_MAIL_SEND_BUDGET: 0,
      WB_CURRENCY: "BDT",
      WB_EVENT_TIMEZONE: "Asia/Dhaka",
    });
  });

  it("fails closed when WB_ENV is missing", () => {
    expect(() => parseServerEnv({})).toThrow(/WB_ENV/);
  });

  it("rejects production and live payment", () => {
    expect(() => parseServerEnv({ WB_ENV: "production" })).toThrow();
    expect(() =>
      parseServerEnv({ WB_ENV: "local", WB_PAYMENT_MODE: "live" }),
    ).toThrow();
  });

  it("never echoes values in errors", () => {
    try {
      parseServerEnv({ WB_ENV: "local", WB_PAYMENT_MODE: "do-not-print-me" });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).not.toContain("do-not-print-me");
    }
  });
});

describe("parsePublicEnv", () => {
  const base = {
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  };

  it("accepts a local URL and publishable key", () => {
    expect(parsePublicEnv(base)).toEqual(base);
  });

  it("rejects a secret key in a public variable", () => {
    expect(() =>
      parsePublicEnv({ ...base, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_x" }),
    ).toThrow(/secret/);
  });

  it("rejects a missing URL", () => {
    expect(() => parsePublicEnv({ ...base, NEXT_PUBLIC_SUPABASE_URL: undefined })).toThrow();
  });
});
