import type { ComponentProps } from "react";
import { buttonClass, type ButtonVariant } from "@/components/ui/button-class";

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  loading?: boolean;
};

export function Button({ variant = "primary", loading = false, disabled, type = "button", className = "", children, ...props }: ButtonProps) {
  return (
    <button {...props} type={type} disabled={disabled || loading} aria-busy={loading || undefined}
      className={buttonClass(variant, `disabled:cursor-not-allowed ${className}`)}>
      {loading && <span aria-hidden="true" className="btn-spinner" />}
      {children}
    </button>
  );
}
