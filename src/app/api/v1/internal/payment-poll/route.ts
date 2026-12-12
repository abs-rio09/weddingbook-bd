import type { NextRequest } from "next/server";
import { runPoll } from "@/server/payment";

/** Internal reconciliation poll (Bearer WB_JOB_AUTH_SECRET); safe to run repeatedly. */
export async function POST(request: NextRequest) {
  return runPoll(request);
}
