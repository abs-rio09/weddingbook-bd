import "server-only";
import { Pool } from "pg";
import type { SqlExecutor } from "@/server/catalog/repository";

/**
 * Pools for the narrow runtime roles (docs/dev/ENVIRONMENT.md).
 * Each returns null when not configured so routes can answer 503 instead of crashing.
 */
const pools = new Map<string, Pool | null>();

function executorFor(variable: "WB_DB_READ_URL" | "WB_DB_MUTATE_URL" | "WB_DB_PAYMENT_URL"): SqlExecutor | null {
  if (!pools.has(variable)) {
    const url = process.env[variable];
    pools.set(variable, url ? new Pool({ connectionString: url, max: 5, statement_timeout: 5000 }) : null);
  }
  const pool = pools.get(variable);
  return pool ? (text, values) => pool.query(text, values) : null;
}

export function getReadExecutor(): SqlExecutor | null {
  return executorFor("WB_DB_READ_URL");
}

/** app_mutate role (WB_DB_MUTATE_URL): narrow write routines only. */
export function getMutateExecutor(): SqlExecutor | null {
  return executorFor("WB_DB_MUTATE_URL");
}

/** app_payment role (WB_DB_PAYMENT_URL): provider evidence, sessions and polling only. */
export function getPaymentExecutor(): SqlExecutor | null {
  return executorFor("WB_DB_PAYMENT_URL");
}
