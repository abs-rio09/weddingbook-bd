import Link from "next/link";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { siteNavigation } from "./site-navigation";

export function SiteFooter({ locale = "en" }: { locale?: Locale }) {
  const t = getMessages(locale);
  const links = siteNavigation(locale);
  const linkClass = "inline-flex min-h-11 items-center rounded-sm px-2 underline-offset-4 hover:underline";
  return (
    <footer lang={locale} className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto max-w-[1200px] space-y-2 px-4 py-6 text-sm text-muted md:px-8">
        <p>{t.shell.brand} — {t.shell.about}</p>
        <p>{t.shell.preview}</p>
        <nav aria-label={t.shell.navigation + " — " + t.legal.navigation} className="space-y-3">
          <ul className="flex flex-wrap gap-x-2">
            {links.primary.map(({ href, label }) => (
              <li key={href}><Link href={href} className={linkClass}>{label}</Link></li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-x-2 border-t border-border pt-2">
            {links.policies.map(({ href, label }) => (
              <li key={href}><Link href={href} className={linkClass}>{label}</Link></li>
            ))}
          </ul>
          <div role="group" aria-label={links.previewLabel} className="flex flex-wrap items-center gap-2 border-t border-border pt-2">
            <span className="font-semibold">{links.previewLabel}</span>
            <ul className="flex flex-wrap gap-x-2">
              {links.previews.map(({ href, label }) => (
                <li key={href}><Link href={href} className={linkClass}>{label}</Link></li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
    </footer>
  );
}
