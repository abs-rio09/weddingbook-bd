import "server-only";
import { getReadExecutor } from "@/server/db";
import { createCatalogRepository, type CatalogRepository } from "@/server/catalog/repository";

/** Catalog repository bound to the read pool, or null when the DB is not configured. */
export function getCatalog(): CatalogRepository | null {
  const sql = getReadExecutor();
  // Media signing arrives with storage (B07-05); until then images are omitted.
  return sql ? createCatalogRepository(sql) : null;
}
