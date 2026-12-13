import type { AdminRow, AdminScreen, CaseReason } from "@/lib/types/admin-preview";

export const reconciliationReasons: CaseReason[] = [
  "amount_mismatch", "currency_mismatch", "high_risk", "late_capture",
  "extra_capture", "provider_id_conflict", "worker_unavailable", "refund_review",
];
export const demoCases: AdminRow[] = reconciliationReasons.map((reason, index) => ({
  id: `DEMO-C${index + 1}`, title: { en: "Demo payment case", bn: "নমুনা পেমেন্ট পর্যালোচনা" },
  reason, status: "open", amountMinor: "600000",
}));
export const demoAdminRows: Record<Exclude<AdminScreen, "overview">, AdminRow[]> = {
  workers: [{ id: "DEMO-W1", title: { en: "Demo Photographer", bn: "নমুনা ফটোগ্রাফার" }, status: "pending" }],
  catalog: [{ id: "DEMO-O1", title: { en: "Demo photography session", bn: "নমুনা ফটোগ্রাফি সেবা" }, status: "published", amountMinor: "2000000" }],
  bookings: [{ id: "DEMO-B1", title: { en: "Demo wedding booking", bn: "নমুনা বিয়ের বুকিং" }, status: "confirmed", amountMinor: "2000000" }],
  payments: demoCases,
  reviews: [{ id: "DEMO-R1", title: { en: "Demo review: fictional test feedback", bn: "নমুনা মতামত: কাল্পনিক পরীক্ষার তথ্য" }, status: "pending" }],
  audit: [{ id: "DEMO-A1", title: { en: "Demo profile review recorded", bn: "নমুনা প্রোফাইল পর্যালোচনা নথিভুক্ত" }, status: "recorded" }],
};
