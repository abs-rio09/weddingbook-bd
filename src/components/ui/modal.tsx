"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ModalProps = {
  id: string;
  open: boolean;
  title: string;
  description?: string;
  closeLabel: string;
  onDismiss: () => void;
  children: ReactNode;
};

/** Native dialog supplies focus containment; the caller controls visibility. */
export function Modal({ id, open, title, description, closeLabel, onDismiss, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [open]);

  return (
    <dialog ref={ref} id={id} aria-labelledby={`${id}-title`} aria-describedby={description ? `${id}-description` : undefined}
      className="m-auto max-h-[90dvh] w-[calc(100vw_-_2rem)] max-w-lg overflow-y-auto rounded-lg border border-border bg-surface p-6 text-text backdrop:bg-text/50"
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      onClose={() => { if (open && ref.current && !ref.current.open) onDismiss(); }}>
      <div className="flex items-start justify-between gap-4">
        <h2 id={`${id}-title`} className="text-xl font-semibold">{title}</h2>
        <button type="button" onClick={onDismiss} className="min-h-11 rounded-sm border border-control-border px-3 text-sm">
          {closeLabel}
        </button>
      </div>
      {description && <p id={`${id}-description`} className="mt-2 text-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </dialog>
  );
}
