import { Skeleton } from "@/components/ui/skeleton";
import { getMessages } from "@/lib/i18n/locale";

/** Safe Suspense fallback: no request cookie read before the route resolves. */
export function PreviewLoading() {
  const label = getMessages("en").states.loading + " / " + getMessages("bn").states.loading;
  return <main id="main" tabIndex={-1}
    className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-8">
    <Skeleton label={label} lines={4} />
  </main>;
}
