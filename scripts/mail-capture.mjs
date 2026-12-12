#!/usr/bin/env node
// Local OTP mail capture (B06-05). Leases guest OTP messages from the outbox as
// app_delivery, decrypts them and writes one JSON file per message into
// .mail-capture/ (gitignored). It never sends email. Refuses outside local/test.
//   WB_DB_DELIVERY_URL=... WB_DATA_KEYSET=... node scripts/mail-capture.mjs [--watch]
import { createDecipheriv } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Same envelope as src/server/guest/crypto.ts: v1.<version>.<iv>.<ciphertext+tag>. */
export function openEnvelope(keyset, context, envelope) {
  const keys = new Map(
    keyset.split(",").filter(Boolean).map((p) => {
      const [v, k] = p.split(":");
      return [Number(v), Buffer.from(k, "base64url")];
    }),
  );
  const [format, v, iv, body] = envelope.split(".");
  const key = keys.get(Number(v));
  if (format !== "v1" || !key) throw new Error("unreadable envelope");
  const raw = Buffer.from(body, "base64url");
  const d = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  d.setAAD(Buffer.from(context));
  d.setAuthTag(raw.subarray(raw.length - 16));
  return Buffer.concat([d.update(raw.subarray(0, raw.length - 16)), d.final()]).toString("utf8");
}

export function renderMessage(keyset, row) {
  const to = openEnvelope(keyset, "guest-contact", row.contactCiphertext);
  const { code, purpose, from } = JSON.parse(openEnvelope(keyset, "guest-otp", row.payloadCiphertext));
  return {
    id: row.id, from, to, subject: "Your WeddingBook BD verification code",
    text: `Your ${purpose} code is ${code}. It expires in 10 minutes. Demo only: never share this code.`,
  };
}

async function main() {
  const env = process.env;
  if (!["local", "test"].includes(env.WB_ENV ?? "local") || (env.WB_MAIL_MODE ?? "capture") !== "capture") {
    throw new Error("mail capture runs only with WB_ENV=local|test and WB_MAIL_MODE=capture");
  }
  if (!env.WB_DB_DELIVERY_URL || !env.WB_DATA_KEYSET) throw new Error("set WB_DB_DELIVERY_URL and WB_DATA_KEYSET");
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: env.WB_DB_DELIVERY_URL });
  await client.connect();
  const dir = join(process.cwd(), ".mail-capture");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const watch = process.argv.includes("--watch");
  try {
    do {
      const { rows } = await client.query("select app_api.outbox_claim(10) as result");
      for (const row of rows[0].result) {
        let sent = false;
        try {
          const message = renderMessage(env.WB_DATA_KEYSET, row);
          writeFileSync(join(dir, `${row.id}.json`), JSON.stringify(message, null, 2), { mode: 0o600 });
          console.log(`captured ${row.id}`);
          sent = true;
        } catch {
          console.error(`could not render ${row.id}`);
        }
        await client.query("select app_api.outbox_complete($1::uuid, $2) as result", [row.id, sent]);
      }
      if (watch) await new Promise((r) => setTimeout(r, 2000));
    } while (watch);
  } finally {
    await client.end();
  }
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
