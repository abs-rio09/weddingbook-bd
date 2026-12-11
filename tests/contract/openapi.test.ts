import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Structural contract checks on docs/data/openapi.v1.json.
 * Full schema validation and DTO generation arrive with the API slices.
 */
type Json = Record<string, unknown>;
const spec = JSON.parse(
  readFileSync("docs/data/openapi.v1.json", "utf8"),
) as Json & { paths: Record<string, Record<string, Json>> };

const METHODS = ["get", "post", "put", "patch", "delete"] as const;
const operations = Object.entries(spec.paths).flatMap(([path, item]) =>
  METHODS.filter((m) => m in item).map((m) => ({ path, method: m, op: item[m] })),
);

function collectRefs(node: unknown, out: string[] = []): string[] {
  if (Array.isArray(node)) {
    node.forEach((n) => collectRefs(n, out));
  } else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k === "$ref" && typeof v === "string") out.push(v);
      else collectRefs(v, out);
    }
  }
  return out;
}

function resolvePointer(ref: string): unknown {
  return ref
    .slice(2)
    .split("/")
    .map((s) => s.replace(/~1/g, "/").replace(/~0/g, "~"))
    .reduce<unknown>((node, key) => (node as Json | undefined)?.[key], spec);
}

describe("OpenAPI v1 contract", () => {
  it("is OpenAPI 3.1", () => {
    expect(spec.openapi).toMatch(/^3\.1\./);
  });

  it("defines 75 operations with unique API-NN ids", () => {
    const ids = operations.map(({ op }) => op.operationId);
    expect(ids).toHaveLength(75);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^API-\d{2}$/);
  });

  it("declares actor and responses on every operation", () => {
    for (const { op } of operations) {
      expect(op["x-actor"]).toBeTypeOf("string");
      expect(Object.keys(op.responses as Json).length).toBeGreaterThan(0);
    }
  });

  it("resolves every internal $ref", () => {
    const refs = collectRefs(spec);
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) {
      expect(ref.startsWith("#/"), ref).toBe(true);
      expect(resolvePointer(ref), ref).toBeDefined();
    }
  });
});
