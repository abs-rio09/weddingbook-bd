import type { ComponentProps } from "react";

type SelectProps = Omit<ComponentProps<"select">, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function Select({ id, label, hint, error, children, className = "", "aria-describedby": describedBy, "aria-invalid": invalid, ...props }: SelectProps) {
  const description = [describedBy, hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <select {...props} id={id} aria-invalid={error ? true : invalid} aria-describedby={description || undefined}
        className={`min-h-11 w-full rounded-sm border border-control-border bg-surface px-3 py-2 text-text disabled:cursor-not-allowed ${className}`}>
        {children}
      </select>
      {hint && <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
