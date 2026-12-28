import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`panel bg-surface p-4 md:p-6 ${className}`} />;
}
