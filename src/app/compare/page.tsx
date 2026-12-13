import { Suspense } from "react";
import { CompareView } from "@/components/compare-view";
import { getRequestLocale } from "@/lib/i18n/request-locale";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
async function Content({ searchParams }: Props) {
  return <CompareView locale={await getRequestLocale()} ids={(await searchParams).ids} />;
}
export default function Page(props: Props) { return <Suspense fallback={null}><Content {...props} /></Suspense>; }
