import type { ReactNode } from "react";

type EmptyStateProps = {
  /** Unique per page; used to associate the heading and description. */
  id: string;
  locale?: "en" | "bn";
  title?: string;
  description?: string;
  action?: ReactNode;
};

const copy = {
  en: { title: "No matching services.", description: "Try another date or filter." },
  bn: { title: "মিলে যায় এমন সেবা পাওয়া যায়নি।", description: "অন্য তারিখ বা ফিল্টার চেষ্টা করুন।" },
} as const;

/** Presentation only; the caller decides when a successful query has no results. */
export function EmptyState({ id, locale = "en", title, description, action }: EmptyStateProps) {
  const text = copy[locale];
  return (
    <section
      lang={locale}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      className="rounded-md border border-border bg-surface px-4 py-8 text-center sm:px-6"
    >
      <h2 id={`${id}-title`} className="text-xl font-semibold text-text">
        {title ?? text.title}
      </h2>
      <p id={`${id}-description`} className="mx-auto mt-2 max-w-prose text-muted">
        {description ?? text.description}
      </p>
      {action != null && <div className="mt-4 flex flex-wrap justify-center gap-3">{action}</div>}
    </section>
  );
}
