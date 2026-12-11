import type { WorkerTileData } from "@/lib/types/worker-tile";

/** Fictional UI examples only. No photographs, contact details or real identities. */
export const mockWorkerTiles = [
  {
    id: "demo-01", slug: "demo-photographer-01",
    name: { en: "Demo Photographer 01", bn: "নমুনা ফটোগ্রাফার ০১" },
    city: { en: "Dhaka", bn: "ঢাকা" }, service: { en: "Photography", bn: "ফটোগ্রাফি" },
    priceMinor: "2000000", rating: null, reviewCount: 0, isDemo: true,
  },
  {
    id: "demo-02", slug: "demo-decorator-02",
    name: { en: "Demo Decorator 02", bn: "নমুনা সাজসজ্জাশিল্পী ০২" },
    city: { en: "Chattogram", bn: "চট্টগ্রাম" }, service: { en: "Decoration", bn: "সাজসজ্জা" },
    priceMinor: "1500000", rating: null, reviewCount: 0, isDemo: true,
  },
  {
    id: "demo-03", slug: "demo-designer-03",
    name: { en: "Demo Designer 03", bn: "নমুনা ডিজাইনার ০৩" },
    city: { en: "Dhaka", bn: "ঢাকা" }, service: { en: "Design", bn: "ডিজাইন" },
    priceMinor: "1200000", rating: null, reviewCount: 0, isDemo: true,
  },
] as const satisfies readonly WorkerTileData[];
