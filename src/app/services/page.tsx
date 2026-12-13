import { Suspense } from "react";
import { ServicesView } from "@/components/services-view";
import { getRequestLocale } from "@/lib/i18n/request-locale";
async function Content() { return <ServicesView locale={await getRequestLocale()} />; }
export default function Page() { return <Suspense fallback={null}><Content /></Suspense>; }
