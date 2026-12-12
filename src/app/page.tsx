import { HomeView } from "@/components/home/home-view";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { mockServices, mockWorkersPage } from "@/lib/mocks/catalog";

// Mock catalog until the public API is wired to the page (fictional data only).
export default async function Home() {
  const locale = await getRequestLocale();
  return <HomeView locale={locale} services={mockServices} workers={mockWorkersPage.items} />;
}
