import type { ComponentProps } from "react";

const variants = {
  primary: "border-primary bg-primary text-surface hover:brightness-110",
  secondary: "border-control-border bg-surface text-text hover:bg-ivory",
  danger: "border-danger bg-danger text-surface hover:brightness-110",
} as const;

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  loading?: boolean;
};

export function Button({ variant = "primary", loading = false, disabled, type = "button", className = "", children, ...props }: ButtonProps) {
  return (
    <button {...props} type={type} disabled={disabled || loading} aria-busy={loading || undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border px-4 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
}
