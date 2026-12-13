import type { SqlExecutor } from "@/server/catalog/repository";
import { PROFILE_SQLSTATES, ProfileDbError, profileResult, type ProfileStore } from "@/server/profile/service";

async function call(sql: SqlExecutor | null, text: string, values: unknown[]) {
  if (!sql) throw new Error("database role is not configured");
  try {
    const { rows } = await sql(text, values);
    return rows[0]?.result;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code && PROFILE_SQLSTATES.has(code)) throw new ProfileDbError(code);
    throw error;
  }
}

/** Routines from migration 20261213000300: read via app_read, update via app_mutate. */
export function sqlProfileStore(read: SqlExecutor, mutate: SqlExecutor | null): ProfileStore {
  return {
    async get(authUserId) {
      return profileResult.parse(await call(read, "select app_api.customer_profile_get($1::uuid) as result", [authUserId]));
    },
    async update(authUserId, expected, displayName, phone, clearPhone) {
      return profileResult.parse(await call(mutate,
        "select app_api.customer_profile_update($1::uuid, $2::timestamptz, $3, $4, $5) as result",
        [authUserId, expected, displayName, phone, clearPhone]));
    },
  };
}
