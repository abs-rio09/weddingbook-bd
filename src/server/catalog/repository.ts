import { z } from "zod";
import {
  availabilitySchema,
  reviewsPageSchema,
  servicesResponseSchema,
  workerPublicSchema,
  workerSortSchema,
  workersPageSchema,
  type Availability,
  type PublicMedia,
  type ReviewsPage,
  type ServicesResponse,
  type WorkerPublic,
  type WorkersPage,
} from "@/lib/types/catalog";

/** Minimal parameterized SQL executor (pg Pool or a test fake). */
export type SqlExecutor = (text: string, values: unknown[]) => Promise<{ rows: Array<{ result: unknown }> }>;

/** Turns a private storage object key into a short-lived URL, or null if unavailable. */
export type MediaSigner = (objectKey: string) => string | null;

export class CatalogInputError extends Error {
  readonly code = "INVALID_INPUT";
}

const slug = z.string().min(1).max(100);
const isoDate = z.iso.date();

export const listWorkersInput = z.strictObject({
  city: slug.optional(),
  category: slug.optional(),
  date: isoDate.optional(),
  maxPriceMinor: z.string().regex(/^(0|[1-9][0-9]{0,18})$/).optional(),
  sort: workerSortSchema.default("recommended"),
  cursor: z.string().min(1).max(2048).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type ListWorkersInput = z.input<typeof listWorkersInput>;

// Media as the database returns it: object key, not a URL.
const rawMedia = z.strictObject({
  id: z.uuid(),
  objectKey: z.string().min(1).max(512),
  altText: z.string().min(1).max(300),
  sortOrder: z.int().min(0),
});
type RawMedia = z.infer<typeof rawMedia>;

function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new CatalogInputError(result.error.issues.map((i) => i.path.join(".") || "input").join(", "));
  }
  return result.data;
}

/** Postgres raises 22023 (invalid_parameter_value) for bad cursors, ranges and limits. */
function isInvalidParameter(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "22023";
}

export function createCatalogRepository(sql: SqlExecutor, signMedia: MediaSigner = () => null) {
  async function call(text: string, values: unknown[]): Promise<unknown> {
    try {
      const { rows } = await sql(text, values);
      return rows[0]?.result ?? null;
    } catch (error) {
      if (isInvalidParameter(error)) {
        throw new CatalogInputError((error as Error).message);
      }
      throw error;
    }
  }

  function toPublicMedia(media: RawMedia): PublicMedia | null {
    const url = signMedia(media.objectKey);
    return url ? { id: media.id, url, altText: media.altText, sortOrder: media.sortOrder } : null;
  }

  // Replace raw media with signed public media, dropping anything that cannot be signed.
  function withSignedMedia(worker: Record<string, unknown>): Record<string, unknown> {
    const image = worker.image ? toPublicMedia(rawMedia.parse(worker.image)) : null;
    const out: Record<string, unknown> = { ...worker, image };
    if (Array.isArray(worker.media)) {
      out.media = worker.media
        .map((m) => toPublicMedia(rawMedia.parse(m)))
        .filter((m): m is PublicMedia => m !== null);
    }
    return out;
  }

  return {
    /** API-01 */
    async listServices(input: { city?: string; category?: string } = {}): Promise<ServicesResponse> {
      const { city, category } = parseInput(
        z.strictObject({ city: slug.optional(), category: slug.optional() }),
        input,
      );
      const result = await call("select app_api.api_01_list_services($1, $2) as result", [
        city ?? null,
        category ?? null,
      ]);
      return servicesResponseSchema.parse(result);
    },

    /** API-02 */
    async listWorkers(input: ListWorkersInput = {}): Promise<WorkersPage> {
      const q = parseInput(listWorkersInput, input);
      const result = (await call(
        "select app_api.api_02_list_workers($1, $2, $3::date, $4::bigint, $5, $6, $7) as result",
        [q.city ?? null, q.category ?? null, q.date ?? null, q.maxPriceMinor ?? null, q.sort, q.cursor ?? null, q.limit],
      )) as { items?: Array<Record<string, unknown>>; nextCursor?: unknown } | null;
      return workersPageSchema.parse({
        items: (result?.items ?? []).map(withSignedMedia),
        nextCursor: result?.nextCursor ?? null,
      });
    },

    /** API-03: null means not found (unpublished or unknown). */
    async getWorker(workerSlug: string): Promise<WorkerPublic | null> {
      const s = parseInput(z.string().min(1).max(120), workerSlug);
      const result = (await call("select app_api.api_03_worker_detail($1) as result", [s])) as Record<
        string,
        unknown
      > | null;
      return result ? workerPublicSchema.parse(withSignedMedia(result)) : null;
    },

    /** API-04: advisory only; null means worker not found. */
    async getAvailability(workerId: string, from: string, to: string): Promise<Availability | null> {
      const q = parseInput(z.strictObject({ workerId: z.uuid(), from: isoDate, to: isoDate }), {
        workerId,
        from,
        to,
      });
      const result = await call("select app_api.api_04_worker_availability($1::uuid, $2::date, $3::date) as result", [
        q.workerId,
        q.from,
        q.to,
      ]);
      return result ? availabilitySchema.parse(result) : null;
    },

    /** API-63: null means worker not found. */
    async listReviews(workerId: string, cursor?: string, limit = 20): Promise<ReviewsPage | null> {
      const q = parseInput(
        z.strictObject({
          workerId: z.uuid(),
          cursor: z.string().min(1).max(2048).optional(),
          limit: z.coerce.number().int().min(1).max(50),
        }),
        { workerId, cursor, limit },
      );
      const result = await call("select app_api.api_63_worker_reviews($1::uuid, $2, $3) as result", [
        q.workerId,
        q.cursor ?? null,
        q.limit,
      ]);
      return result ? reviewsPageSchema.parse(result) : null;
    },
  };
}

export type CatalogRepository = ReturnType<typeof createCatalogRepository>;
