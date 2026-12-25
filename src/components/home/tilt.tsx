"use client";

import type { PointerEvent, ReactNode } from "react";

/** Leans its child towards a mouse pointer. Touch and reduced motion keep it flat. */
export function Tilt({ children, className = "" }: { children: ReactNode; className?: string }) {
  function lean(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--ry", `${(((event.clientX - box.left) / box.width - 0.5) * 14).toFixed(1)}deg`);
    event.currentTarget.style.setProperty("--rx", `${((0.5 - (event.clientY - box.top) / box.height) * 12).toFixed(1)}deg`);
  }
  function rest(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.removeProperty("--rx");
    event.currentTarget.style.removeProperty("--ry");
  }
  return <div className={`tilt ${className}`} onPointerMove={lean} onPointerLeave={rest}><div className="tilt-body">{children}</div></div>;
}
