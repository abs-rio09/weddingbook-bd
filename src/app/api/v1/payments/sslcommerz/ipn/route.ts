import type { NextRequest } from "next/server";
import { runIpn } from "@/server/payment";

/** API-21 POST /payments/sslcommerz/ipn (provider form; validated independently) */
export async function POST(request: NextRequest) {
  return runIpn(request);
}
