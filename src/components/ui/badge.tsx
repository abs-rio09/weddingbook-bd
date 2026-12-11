import type { ComponentProps } from "react";

const tones = { neutral: "text-muted", success: "text-success", warning: "text-warning", danger: "text-danger" } as const;
type BadgeProps = ComponentProps<"span"> & { tone?: keyof typeof tones };

/** The caller provides a translated text label; color is only supplemental. */
export function Badge({ tone = "neutral", className = "", ...props }: BadgeProps) {
  return <span {...props} className={`inline-flex rounded-full border border-current bg-surface px-2 py-1 text-sm font-medium ${tones[tone]} ${className}`} />;
}
