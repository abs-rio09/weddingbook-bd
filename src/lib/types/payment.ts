/** API-20 display contract. It does not authorize payments or verify a gateway. */
export type PaymentStatus = {
  captureStatus: "none" | "initiated" | "pending" | "validated" | "failed" | "expired";
  allocationStatus: "none" | "allocated";
  refundStatus: "none" | "requested" | "partial" | "refunded" | "failed";
  reviewRequired: boolean;
  verifiedAdvanceMinor: string;
  outstandingMinor: string;
  allowedActions: ("pay_advance" | "retry_payment" | "check_status")[];
  attempts: { id: string; status: string; createdAt: string; verifiedAt: string | null }[];
};
