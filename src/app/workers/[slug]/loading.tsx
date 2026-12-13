import { Skeleton } from "@/components/ui/skeleton";

// Route-level Suspense fallback while live catalogue data loads. The locale cookie is not read
// here (that would suspend too), so the screen-reader label is bilingual.
export default function Loading() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1200px] px-4 py-12 md:px-8">
      <Skeleton label="Loading… / লোড হচ্ছে…" lines={6} />
    </main>
  );
}
