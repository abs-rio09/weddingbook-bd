import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { CatalogInputError } from "@/server/catalog/repository";

type ErrorCode = "INVALID_INPUT" | "NOT_FOUND" | "SERVICE_UNAVAILABLE";

export function errorResponse(status: number, code: ErrorCode, message: string) {
  return NextResponse.json(
    { error: { code, message, requestId: randomUUID() } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function dataResponse(data: unknown) {
  return NextResponse.json(
    { data, meta: { requestId: randomUUID() } },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Maps known failures to the OpenAPI error envelope; never leaks internals. */
export async function handle(run: () => Promise<unknown | null>) {
  try {
    const data = await run();
    return data === null ? errorResponse(404, "NOT_FOUND", "Not found") : dataResponse(data);
  } catch (error) {
    if (error instanceof CatalogInputError) {
      return errorResponse(400, "INVALID_INPUT", "Invalid request parameters");
    }
    if (error instanceof ZodError) {
      // The database returned something outside the public contract: fail closed.
      console.error("catalog contract violation", error.issues.length);
      return errorResponse(503, "SERVICE_UNAVAILABLE", "Service unavailable");
    }
    console.error("catalog request failed");
    return errorResponse(503, "SERVICE_UNAVAILABLE", "Service unavailable");
  }
}
