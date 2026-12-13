export type AdminScreen = "overview" | "workers" | "catalog" | "bookings" | "payments" | "reviews" | "audit";
export type CaseReason = "amount_mismatch" | "currency_mismatch" | "high_risk" | "late_capture" | "extra_capture" | "provider_id_conflict" | "worker_unavailable" | "refund_review";
export type AdminRow = {
  id: string;
  title: { en: string; bn: string };
  status: "pending" | "confirmed" | "published" | "recorded" | "open";
  amountMinor?: string;
  reason?: CaseReason;
};
