#!/usr/bin/env node
// Guarded wrapper around the pinned Supabase CLI for the LOCAL Docker database only.
// Usage: node scripts/db-local.mjs <start|stop|reset|test>
import { spawnSync } from "node:child_process";

const env = {
  ...process.env,
  SUPABASE_TELEMETRY_DISABLED: "1",
  DO_NOT_TRACK: "1",
};

// Refuse anything that could point the CLI at a hosted project.
for (const name of ["SUPABASE_DB_URL", "SUPABASE_PROJECT_REF", "SUPABASE_ACCESS_TOKEN"]) {
  if (env[name]) {
    console.error(`Refusing to run: ${name} is set. This script only touches the local database.`);
    process.exit(2);
  }
}

function supabase(...args) {
  const result = spawnSync("npx", ["--no-install", "supabase", ...args], {
    stdio: "inherit",
    env,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function node(script) {
  const result = spawnSync(process.execPath, [script], { stdio: "inherit", env });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const command = process.argv[2];
switch (command) {
  case "start":
    supabase("db", "start");
    break;
  case "stop":
    supabase("stop", "--no-backup");
    break;
  case "reset":
    supabase("db", "reset", "--local");
    break;
  case "test":
    // Disposable run: start, rebuild from empty migrations, then pgTAP.
    supabase("db", "start");
    supabase("db", "reset", "--local");
    supabase("test", "db");
    node("tests/db/calendar-concurrency.mjs");
    node("tests/db/booking-concurrency.mjs");
    node("tests/db/payment-concurrency.mjs");
    break;
  default:
    console.error("Usage: node scripts/db-local.mjs <start|stop|reset|test>");
    process.exit(2);
}
