import { Skeleton } from "@/components/ui/skeleton";

// Route-level Suspense fallback while the offer and dates load (bilingual label, no cookie read).
export default function Loading() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[960px] px-4 py-12 md:px-8">
      <Skeleton label="Loading… / লোড হচ্ছে…" lines={6} />
    </main>
  );
}
