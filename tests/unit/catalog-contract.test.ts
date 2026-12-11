import { describe, expect, it } from "vitest";
import {
  availabilitySchema,
  servicesResponseSchema,
  workerPublicSchema,
  workersPageSchema,
} from "@/lib/types/catalog";
import { mockAvailability, mockServices, mockWorkerDetail, mockWorkersPage } from "@/lib/mocks/catalog";
import { CatalogInputError, createCatalogRepository, type SqlExecutor } from "@/server/catalog/repository";

describe("catalog mocks follow the public contract", () => {
  it("parse with the strict schemas", () => {
    expect(() => servicesResponseSchema.parse(mockServices)).not.toThrow();
    expect(() => workersPageSchema.parse(mockWorkersPage)).not.toThrow();
    expect(() => workerPublicSchema.parse(mockWorkerDetail)).not.toThrow();
    expect(() => availabilitySchema.parse(mockAvailability)).not.toThrow();
  });

  it("reject a private field sneaking into a worker card", () => {
    const leaked = { ...mockWorkersPage.items[0], phone: "01700000000" };
    expect(() => workersPageSchema.parse({ items: [leaked], nextCursor: null })).toThrow();
  });
});

function fakeSql(result: unknown, calls: Array<[string, unknown[]]> = []): SqlExecutor {
  return async (text, values) => {
    calls.push([text, values]);
    return { rows: [{ result }] };
  };
}

describe("catalog repository", () => {
  it("passes validated, parameterized inputs to the routine", async () => {
    const calls: Array<[string, unknown[]]> = [];
    const repo = createCatalogRepository(fakeSql({ items: [], nextCursor: null }, calls));
    await repo.listWorkers({ city: "dhaka", limit: "5" as unknown as number });
    expect(calls[0][0]).toContain("app_api.api_02_list_workers($1");
    expect(calls[0][1]).toEqual(["dhaka", null, null, null, "recommended", null, 5]);
  });

  it("rejects unknown filters and bad values before touching the database", async () => {
    const calls: Array<[string, unknown[]]> = [];
    const repo = createCatalogRepository(fakeSql(null, calls));
    await expect(repo.listWorkers({ limit: 51 })).rejects.toBeInstanceOf(CatalogInputError);
    await expect(repo.listWorkers({ sort: "cheap" as never })).rejects.toBeInstanceOf(CatalogInputError);
    await expect(repo.listWorkers({ role: "admin" } as never)).rejects.toBeInstanceOf(CatalogInputError);
    await expect(repo.getAvailability("not-a-uuid", "2027-01-01", "2027-01-02")).rejects.toBeInstanceOf(
      CatalogInputError,
    );
    expect(calls).toHaveLength(0);
  });

  it("maps database 22023 errors to input errors", async () => {
    const repo = createCatalogRepository(async () => {
      throw Object.assign(new Error("invalid cursor"), { code: "22023" });
    });
    await expect(repo.listWorkers({ cursor: "x" })).rejects.toBeInstanceOf(CatalogInputError);
  });

  it("returns null for unpublished workers", async () => {
    const repo = createCatalogRepository(fakeSql(null));
    await expect(repo.getWorker("jewel-makeup-27")).resolves.toBeNull();
  });

  it("signs approved media and drops media it cannot sign", async () => {
    const media = { id: "00000000-0000-4000-8000-000000000001", objectKey: "w/1.webp", altText: "Demo", sortOrder: 0 };
    const raw = { ...mockWorkerDetail, image: media, media: [media] };
    const unsigned = await createCatalogRepository(fakeSql(raw)).getWorker("ayaan-photography-1");
    expect(unsigned?.image).toBeNull();
    expect(unsigned?.media).toEqual([]);

    const signed = await createCatalogRepository(fakeSql(raw), (key) => `https://media.example.invalid/${key}`).getWorker(
      "ayaan-photography-1",
    );
    expect(signed?.image?.url).toBe("https://media.example.invalid/w/1.webp");
    expect(signed?.media).toHaveLength(1);
  });

  it("fails closed when the database returns fields outside the contract", async () => {
    const repo = createCatalogRepository(fakeSql({ ...mockServices, secret: "x" }));
    await expect(repo.listServices()).rejects.toThrow();
  });
});
