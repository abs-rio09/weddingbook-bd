#!/usr/bin/env node
// B07-01 concurrency check against the LOCAL database (run by `npm run test:db`).
// Proves: one writer per worker/date (second writer waits on the slot lock),
// different workers and different dates are independent, and the waiting writer
// sees the committed state (no double change). All changes are undone at the end.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import pg from "pg";

const url = process.env.WB_LOCAL_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!/@(127\.0\.0\.1|localhost):54322\//.test(url)) throw new Error("local database only");

const sid = (kind, n) => {
  const h = createHash("md5").update(`wb-seed-${kind}-${n}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const DATE = "2027-04-01";
const block = (c, w, date = DATE) => c.query("select app_api.calendar_block($1, null, $2, null) as r", [sid("user", w), date]);
const unblock = (c, w, date = DATE) => c.query("select app_api.calendar_unblock($1, null, $2, null)", [sid("user", w), date]);

const [a, b, c] = [new pg.Client(url), new pg.Client(url), new pg.Client(url)];
await Promise.all([a, b, c].map((x) => x.connect()));
try {
  await a.query("begin");
  await block(a, 1); // A holds the (worker 1, DATE) slot lock

  // Same worker/date: B cannot proceed while A holds the lock.
  await b.query("begin");
  await b.query("set local lock_timeout = '300ms'");
  await assert.rejects(block(b, 1), (e) => e.code === "55P03", "second writer on same worker/date must wait");
  await b.query("rollback");

  // Different worker, same date, and same worker, different date: independent.
  await c.query("set lock_timeout = '300ms'");
  await block(c, 2);
  await block(c, 1, "2027-04-02");

  // B waits for A, then sees A's committed block and changes nothing.
  const waiting = block(b, 1);
  await new Promise((r) => setTimeout(r, 150));
  await a.query("commit");
  assert.equal((await waiting).rows[0].r.kind, "blocked");
  const { rows } = await c.query(
    "select count(*)::int as n from app_private.audit_events where action = 'calendar.block' and target_id = $1 and redacted_meta->>'date' = $2",
    [sid("worker", 1), DATE],
  );
  assert.equal(rows[0].n, 1, "exactly one block recorded");
  console.log("calendar concurrency: ok (same slot serialized, other worker/date independent, no double change)");
} finally {
  await a.query("rollback").catch(() => {});
  await unblock(c, 1).catch(() => {});
  await unblock(c, 2).catch(() => {});
  await unblock(c, 1, "2027-04-02").catch(() => {});
  await Promise.all([a, b, c].map((x) => x.end()));
}
