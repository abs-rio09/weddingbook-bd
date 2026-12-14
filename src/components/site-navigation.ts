import { getMessages, type Locale } from "@/lib/i18n/locale";

/** Navigation labels reuse approved bilingual catalogs; no new copy keys. */
export function siteNavigation(locale: Locale) {
  const t = getMessages(locale);
  return {
    primary: [
      { href: "/", label: t.shell.home },
      { href: "/services", label: t.shell.services },
      { href: "/compare", label: t.compare.title },
      { href: "/workers", label: t.shell.workers },
      { href: "/booking/track", label: t.shell.track },
      { href: "/help", label: t.legal.pages.help.title },
      { href: "/login", label: t.account.titles.login },
    ],
    policies: [
      { href: "/terms", label: t.legal.pages.terms.title },
      { href: "/privacy", label: t.legal.pages.privacy.title },
      { href: "/cancellation-policy", label: t.legal.pages.cancellation.title },
      { href: "/register", label: t.account.titles.register },
    ],
    previews: [
      { href: "/worker/dashboard", label: t.workerDashboard.titles.dashboard },
      { href: "/admin", label: t.adminDashboard.titles.overview },
    ],
    previewLabel: t.workerDashboard.preview.split(":")[0],
  };
}
