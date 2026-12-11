import { getMessages, type Locale } from "@/lib/i18n/locale";

export function SiteFooter({ locale = "en" }: { locale?: Locale }) {
  const text = getMessages(locale).shell;
  return (
    <footer lang={locale} className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto max-w-[1200px] px-4 py-6 text-sm text-muted md:px-8">
        <p>{text.brand} — {text.about}</p>
        <p>{text.preview}</p>
      </div>
    </footer>
  );
}
