"use client";

type ToastProps = {
  message: string;
  tone?: "info" | "success" | "error";
} & ({ onDismiss: () => void; dismissLabel: string } | { onDismiss?: never; dismissLabel?: never });

const tones = { info: "border-info", success: "border-success", error: "border-danger" } as const;

/** Persistent by default; important feedback is never hidden by an arbitrary timer. */
export function Toast({ message, tone = "info", onDismiss, dismissLabel }: ToastProps) {
  return (
    <div role={tone === "error" ? "alert" : "status"} aria-atomic="true"
      className={`flex items-center justify-between gap-4 rounded-md border-l-4 bg-surface p-4 text-text shadow-sm ${tones[tone]}`}>
      <p>{message}</p>
      {onDismiss && <button type="button" onClick={onDismiss} className="min-h-11 rounded-sm border border-control-border px-3 text-sm">{dismissLabel}</button>}
    </div>
  );
}
