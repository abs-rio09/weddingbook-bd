import { z } from "zod";
import type { SqlExecutor } from "@/server/catalog/repository";
import type { IdentityStore } from "@/server/auth/service";

const account = z.object({
  accountId: z.uuid(),
  role: z.enum(["customer", "worker", "admin"]),
  status: z.enum(["invited", "active", "suspended", "revoked"]),
});

/** DB-backed identity store: app_read for lookups, app_mutate for writes. */
export function sqlIdentityStore(read: SqlExecutor, mutate: SqlExecutor | null): IdentityStore {
  function needMutate(): SqlExecutor {
    if (!mutate) throw new Error("identity writes are not configured");
    return mutate;
  }
  return {
    async lookup(authUserId) {
      const { rows } = await read("select app_api.resolve_actor($1::uuid) as result", [authUserId]);
      const r = rows[0]?.result;
      return r ? account.parse(r) : null;
    },
    async registerCustomer(authUserId, displayName) {
      const { rows } = await needMutate()("select app_api.register_customer($1::uuid, $2) as result", [
        authUserId,
        displayName,
      ]);
      return account.extend({ created: z.boolean() }).parse(rows[0]?.result);
    },
    async acceptWorkerInvite(authUserId, nonceDigest) {
      const { rows } = await needMutate()("select app_api.accept_worker_invite($1::uuid, $2) as result", [
        authUserId,
        nonceDigest,
      ]);
      return account.parse(rows[0]?.result);
    },
  };
}
