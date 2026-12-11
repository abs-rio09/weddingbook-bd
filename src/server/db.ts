import "server-only";
import { Pool } from "pg";
import type { SqlExecutor } from "@/server/catalog/repository";

/**
 * Read-only pool for the app_read role (WB_DB_READ_URL, docs/dev/ENVIRONMENT.md).
 * Returns null when not configured so routes can answer 503 instead of crashing.
 */
let readPool: Pool | null | undefined;

export function getReadExecutor(): SqlExecutor | null {
  if (readPool === undefined) {
    const url = process.env.WB_DB_READ_URL;
    readPool = url ? new Pool({ connectionString: url, max: 5, statement_timeout: 5000 }) : null;
  }
  const pool = readPool;
  return pool ? (text, values) => pool.query(text, values) : null;
}
