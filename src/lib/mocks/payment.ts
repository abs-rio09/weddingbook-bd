import type { PaymentStatus } from "@/lib/types/payment";

const pending: PaymentStatus = {
  captureStatus: "pending", allocationStatus: "none", refundStatus: "none", reviewRequired: false,
  verifiedAdvanceMinor: "0", outstandingMinor: "2000000", allowedActions: ["check_status"],
  attempts: [{ id: "00000000-0000-4000-8000-000000000801", status: "pending", createdAt: "2026-12-13T00:00:00Z", verifiedAt: null }],
};
export const demoPaymentStates = {
  pending,
  allocated: { ...pending, captureStatus: "validated", allocationStatus: "allocated", verifiedAdvanceMinor: "600000", outstandingMinor: "1400000",
    attempts: [{ ...pending.attempts[0], status: "validated", verifiedAt: "2026-12-13T00:01:00Z" }] },
  failed: { ...pending, captureStatus: "failed", allowedActions: ["retry_payment", "check_status"], attempts: [{ ...pending.attempts[0], status: "failed" }] },
  expired: { ...pending, captureStatus: "expired", allowedActions: ["retry_payment", "check_status"], attempts: [{ ...pending.attempts[0], status: "expired" }] },
  review: { ...pending, captureStatus: "validated", reviewRequired: true,
    attempts: [{ ...pending.attempts[0], status: "validated", verifiedAt: "2026-12-13T00:01:00Z" }] },
} satisfies Record<string, PaymentStatus>;
