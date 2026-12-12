#!/usr/bin/env node
// B07-02 concurrency check against the LOCAL database (run by `npm run test:db`).
// Two checkouts for the same worker/date: the second waits on the slot lock and then
// gets DATE_UNAVAILABLE (WB409); a checkout for another worker is independent.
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
const DATE = "2027-06-01";
const run = Date.now().toString(36);
const city = (w) => sid("city", ((w - 1) % 4) + 1);

async function guest(c, n) {
  const g = sid(`race-guest-${run}`, n);
  const token = createHash("sha256").update(`race-${run}-${n}`).digest("hex");
  await c.query("insert into app_private.guest_principals (id, contact_ciphertext, contact_lookup_hmac, verified_at, key_version) values ($1, 'ct', $2, now(), 1)",
    [g, `race-${run}-${n}`]);
  await c.query("insert into app_private.guest_grants (guest_id, scope, token_digest, expires_at, verified_at) values ($1, 'checkout', $2, now() + interval '30 minutes', now())",
    [g, token]);
  return { token, hmac: `race-${run}-${n}` };
}
const book = (c, w, who) => c.query(
  `select app_api.booking_create('guest', null, $1, $2, 'fp', $3, 1, $4, $5, 'wedding', null, $6, $7,
     'ct', 'ct', 'ct', 'ct', null, 1) as r`,
  [who.token, `race-key-${run}-${w}-${who.hmac}`.slice(0, 120), sid("offer", w * 10 + 1), DATE, city(w), sid("policy", 1), who.hmac]);

const [a, b, c] = [new pg.Client(url), new pg.Client(url), new pg.Client(url)];
await Promise.all([a, b, c].map((x) => x.connect()));
try {
  const [g1, g2, g3] = [await guest(c, 1), await guest(c, 2), await guest(c, 3)];
  await a.query("begin");
  await book(a, 5, g1); // A holds (worker 5, DATE)

  await b.query("begin");
  await b.query("set local lock_timeout = '300ms'");
  await assert.rejects(book(b, 5, g2), (e) => e.code === "55P03", "second checkout on the same worker/date must wait");
  await b.query("rollback");

  await c.query("set lock_timeout = '300ms'");
  assert.equal((await book(c, 6, g3)).rows[0].r.status, "pending_payment", "another worker is independent");

  const waiting = book(b, 5, g2).then(() => "booked", (e) => e.code);
  await new Promise((r) => setTimeout(r, 150));
  await a.query("commit");
  assert.equal(await waiting, "WB409", "after the first commits, the second gets DATE_UNAVAILABLE");
  const { rows } = await c.query(
    "select count(*)::int as n from app_private.bookings where worker_id = $1 and event_date = $2", [sid("worker", 5), DATE]);
  assert.equal(rows[0].n, 1, "exactly one booking for the worker/date");
  console.log("booking concurrency: ok (one hold per worker/date, other worker independent)");
} finally {
  await a.query("rollback").catch(() => {});
  await Promise.all([a, b, c].map((x) => x.end()));
}
