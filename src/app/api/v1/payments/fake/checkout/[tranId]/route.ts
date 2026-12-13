import { NextResponse, type NextRequest } from "next/server";
import { fakeOrNull } from "@/server/payment";

type Ctx = RouteContext<"/api/v1/payments/fake/checkout/[tranId]">;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const headers = { "Cache-Control": "no-store", "Content-Type": "text/html; charset=utf-8" };

/** Local fake hosted checkout page (WB_PAYMENT_MODE=fake, local/test only). No real money. */
export async function GET(_request: NextRequest, ctx: Ctx) {
  const { tranId } = await ctx.params;
  const fake = fakeOrNull();
  const entry = fake && /^[A-Za-z0-9]{16,30}$/.test(tranId) ? fake.entry(tranId) : null;
  if (!entry || entry.state !== "open") return new NextResponse("Not found", { status: 404, headers });
  const button = (outcome: string, label: string) =>
    `<form method="post" action="/api/v1/payments/fake/pay"><input type="hidden" name="tran_id" value="${esc(tranId)}">` +
    `<input type="hidden" name="outcome" value="${outcome}"><button type="submit">${label}</button></form>`;
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Fake payment gateway</title></head><body>` +
      `<h1>Fake payment gateway (local test only)</h1><p>Amount: BDT ${esc(entry.amount)}</p>` +
      button("success", "Pay (success)") + button("fail", "Fail payment") + button("cancel", "Cancel") +
      `</body></html>`,
    { status: 200, headers },
  );
}
