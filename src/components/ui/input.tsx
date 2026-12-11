import type { ComponentProps } from "react";

export type InputProps = Omit<ComponentProps<"input">, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function Input({ id, label, hint, error, className = "", "aria-describedby": describedBy, "aria-invalid": invalid, ...props }: InputProps) {
  const description = [describedBy, hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input {...props} id={id} aria-invalid={error ? true : invalid} aria-describedby={description || undefined}
        className={`min-h-11 w-full rounded-sm border border-control-border bg-surface px-3 py-2 text-text disabled:cursor-not-allowed ${className}`} />
      {hint && <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
