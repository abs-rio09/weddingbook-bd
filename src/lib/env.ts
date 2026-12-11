import { z } from "zod";

/**
 * Fail-closed environment validation (docs/dev/ENVIRONMENT.md).
 * Production and live payment are not authorized, so they are rejected here.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1)
    // A publishable key must never be a secret or service-role key.
    .refine((v) => !v.startsWith("sb_secret_"), "secret key in public variable"),
});

const serverSchema = z.object({
  WB_ENV: z.enum(["local", "test", "preview"]),
  WB_PAYMENT_MODE: z.enum(["fake", "sandbox"]).default("fake"),
  WB_MAIL_MODE: z.enum(["capture", "sandbox"]).default("capture"),
  WB_MAIL_SEND_BUDGET: z.coerce.number().int().min(0).default(0),
  WB_DEFAULT_LOCALE: z.enum(["en", "bn"]).default("en"),
  WB_EVENT_TIMEZONE: z.literal("Asia/Dhaka").default("Asia/Dhaka"),
  WB_CURRENCY: z.literal("BDT").default("BDT"),
});

export type PublicEnv = z.infer<typeof publicSchema>;
export type ServerEnv = z.infer<typeof serverSchema>;

type Source = Record<string, string | undefined>;

function format(error: z.ZodError): string {
  // Report variable names only, never values.
  return error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
}

export function parsePublicEnv(source: Source): PublicEnv {
  const result = publicSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid public environment: ${format(result.error)}`);
  }
  return result.data;
}

export function parseServerEnv(source: Source): ServerEnv {
  const result = serverSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid server environment: ${format(result.error)}`);
  }
  return result.data;
}

/** Next.js inlines NEXT_PUBLIC_* only when referenced literally. */
export function readPublicEnv(): PublicEnv {
  return parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
