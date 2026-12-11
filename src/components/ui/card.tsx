import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`rounded-md border border-border bg-surface p-4 md:p-6 ${className}`} />;
}
