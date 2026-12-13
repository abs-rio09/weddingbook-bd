import { z } from "zod";

/** API-24 / API-25: the active customer's own safe profile (displayName, phone). */
export const profileResult = z.strictObject({
  displayName: z.string(), phone: z.string().nullable(), updatedAt: z.string(),
});
export type Profile = z.infer<typeof profileResult>;

export class ProfileDbError extends Error {
  constructor(readonly sqlState: string) {
    super(sqlState);
  }
}

export interface ProfileStore {
  get(authUserId: string): Promise<Profile>;
  update(authUserId: string, expectedUpdatedAt: string, displayName: string | null, phone: string | null,
         clearPhone: boolean): Promise<Profile>;
}

export type Outcome = { status: number; body?: unknown; code?: string };
const fail = (status: number, code: string): Outcome => ({ status, code });
const ERRORS: Record<string, Outcome> = {
  P0002: fail(404, "NOT_FOUND"), "42501": fail(403, "FORBIDDEN"), "22023": fail(400, "INVALID_INPUT"),
  WB409: fail(409, "PROFILE_CHANGED"),
};
export const PROFILE_SQLSTATES = new Set(Object.keys(ERRORS));

async function run(action: () => Promise<Outcome>): Promise<Outcome> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof ProfileDbError && ERRORS[error.sqlState]) return ERRORS[error.sqlState];
    throw error;
  }
}

/** Only these fields; email changes go through the auth provider's verified workflow. */
const patchBody = z.strictObject({
  expectedUpdatedAt: z.iso.datetime({ offset: true }),
  displayName: z.string().trim().min(1).max(100).optional(),
  phone: z.union([z.string().trim().regex(/^\+?[0-9]{6,15}$/), z.null()]).optional(),
}).refine((b) => b.displayName !== undefined || b.phone !== undefined, { message: "nothing to change" });

export function createProfileService(store: ProfileStore) {
  return {
    async get(authUserId: string): Promise<Outcome> {
      return run(async () => ({ status: 200, body: await store.get(authUserId) }));
    },
    async update(authUserId: string, input: unknown): Promise<Outcome> {
      const b = patchBody.safeParse(input);
      if (!b.success) return fail(400, "INVALID_INPUT");
      const { expectedUpdatedAt, displayName, phone } = b.data;
      return run(async () => ({
        status: 200,
        body: await store.update(authUserId, expectedUpdatedAt, displayName ?? null, phone ?? null, phone === null),
      }));
    },
  };
}
