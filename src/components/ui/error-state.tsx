import { getMessages, type Locale } from "@/lib/i18n/locale";

type ErrorStateProps = { locale: Locale; message?: string };

/** Read-only alert; errors never imply a server mutation. */
export function ErrorState({ locale, message }: ErrorStateProps) {
  return <p role="alert" lang={locale}
    className="rounded-md border border-control-border bg-surface px-4 py-3 text-danger">
    {message ?? getMessages(locale).states.error}
  </p>;
}
