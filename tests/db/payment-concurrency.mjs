#!/usr/bin/env node
// B07-03 concurrency check against the LOCAL database (run by `npm run test:db`).
// The same validated capture arrives twice at once (IPN and browser return): the second
// waits on the attempt lock and never allocates again. A second, different capture for the
// same attempt is an extra capture for review, never a second allocation.
// Leaves fictional rows in the local DB (audit is append-only); `db reset` clears them.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import pg from "pg";

const url = process.env.WB_LOCAL_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!/@(127\.0\.0\.1|localhost):54322\//.test(url)) throw new Error("local database only");

const sid = (kind, n) => {
  const h = createHash("md5").update(`wb-seed-${kind}-${n}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const run = Date.now().toString(36);
const W = 7;
const DATE = "2027-06-02";
const tran = `RACE${run}`.replace(/[^A-Za-z0-9]/g, "").padEnd(20, "0").slice(0, 20);

const [a, b] = [new pg.Client(url), new pg.Client(url)];
await Promise.all([a, b].map((x) => x.connect()));
try {
  const g = sid(`pay-race-guest-${run}`, 1);
  const token = createHash("sha256").update(`pay-race-${run}`).digest("hex");
  await a.query("insert into app_private.guest_principals (id, contact_ciphertext, contact_lookup_hmac, verified_at, key_version) values ($1, 'ct', $2, now(), 1)",
    [g, `pay-race-${run}`]);
  await a.query("insert into app_private.guest_grants (guest_id, scope, token_digest, expires_at, verified_at) values ($1, 'checkout', $2, now() + interval '30 minutes', now())",
    [g, token]);
  const booking = (await a.query(
    `select app_api.booking_create('guest', null, $1, $2, 'fp', $3, 1, $4, $5, 'wedding', null, $6, $7,
       'ct', 'ct', 'ct', 'ct', null, 1) as r`,
    [token, `pay-race-key-${run}`, sid("offer", W * 10 + 1), DATE, sid("city", ((W - 1) % 4) + 1), sid("policy", 1), `pay-race-${run}`],
  )).rows[0].r;
  const start = (await a.query("select app_api.payment_start($1, null, $2, 'fake', $3) as r", [booking.id, token, tran])).rows[0].r;
  const amount = booking.amounts.advanceMinor;
  const apply = (c, source, val, bank) => c.query(
    "select app_api.payment_apply_evidence('fake', $1, $2, 'captured', $3, $4, $5, 'BDT', 0) as r",
    [tran, source, val, bank, amount]).then((r) => r.rows[0].r.outcome);

  await a.query("begin");
  assert.equal(await apply(a, "ipn", `VAL${run}`, `BANK${run}`), "allocated");
  const waiting = apply(b, "return", `VAL${run}`, `BANK${run}`);
  await new Promise((r) => setTimeout(r, 150));
  await a.query("commit");
  const second = await waiting;
  assert.ok(["duplicate", "replay"].includes(second), `same capture again must not allocate (got ${second})`);
  assert.equal(await apply(b, "poll", `VAL2${run}`, `BANK2${run}`), "extra_capture", "a different capture is for review");

  const n = async (sql) => (await a.query(sql, [booking.id])).rows[0].n;
  assert.equal(await n("select count(*)::int as n from app_private.payment_allocations where booking_id = $1"), 1, "exactly one allocation");
  assert.equal(await n("select count(*)::int as n from app_private.bookings where id = $1 and status = 'confirmed'"), 1, "booking confirmed once");
  assert.equal(await n(
    "select count(*)::int as n from app_private.reconciliation_cases where booking_id = $1 and status = 'open'"), 1, "extra capture opened one case");
  assert.equal(start.created, true);
  console.log("payment concurrency: ok (one allocation under concurrent duplicate evidence, extra capture to review)");
} finally {
  await a.query("rollback").catch(() => {});
  await Promise.all([a, b].map((x) => x.end()));
}
