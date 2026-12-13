import { NextResponse, type NextRequest } from "next/server";
import { buildService, fakeOrNull } from "@/server/payment";
import { isTrustedOrigin, trustedOriginFor } from "@/server/security/origin";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const headers = { "Cache-Control": "no-store", "Content-Type": "text/html; charset=utf-8" };

/**
 * Local fake gateway "pay" action: records the outcome in the fake ledger, delivers the
 * server-to-server IPN (API-21 path) and shows a button that posts the browser return (API-22).
 */
export async function POST(request: NextRequest) {
  const fake = fakeOrNull();
  const origin = trustedOriginFor(request.url);
  if (!fake || !origin) return new NextResponse("Not found", { status: 404, headers });
  if (!isTrustedOrigin(request.headers.get("origin"), origin)) return new NextResponse("Forbidden", { status: 403, headers });
  const data = await request.formData().catch(() => null);
  const tranId = data?.get("tran_id");
  const outcome = data?.get("outcome");
  if (typeof tranId !== "string" || !/^[A-Za-z0-9]{16,30}$/.test(tranId) ||
      (outcome !== "success" && outcome !== "fail" && outcome !== "cancel")) {
    return new NextResponse("Invalid", { status: 400, headers });
  }
  const fields = fake.pay(tranId, outcome);
  if (!fields) return new NextResponse("Not found", { status: 404, headers });
  const service = buildService(origin);
  if (service) {
    try {
      await service.providerPost("ipn", fields);
    } catch {
      console.error("fake ipn deferred");  // polling picks it up
    }
  }
  const inputs = Object.entries(fields)
    .map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(String(v))}">`).join("");
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Fake payment gateway</title></head><body>` +
      `<p>Fake gateway finished: ${esc(outcome)}.</p><form method="post" action="/api/v1/payments/sslcommerz/return/${outcome}">` +
      `${inputs}<button type="submit">Return to WeddingBook</button></form></body></html>`,
    { status: 200, headers },
  );
}
