"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

type HeroStageProps = { pauseLabel: string; playLabel: string; children: ReactNode };

/** Holds the hero scene: pointer parallax, a pause control, and no animation while off-screen. */
export function HeroStage({ pauseLabel, playLabel, children }: HeroStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  function follow(event: PointerEvent<HTMLDivElement>) {
    if (paused || event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--px", ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
    event.currentTarget.style.setProperty("--py", ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
  }

  return (
    <div ref={ref} className="hero-stage" data-motion={paused || !visible ? "paused" : "running"} onPointerMove={follow}>
      {children}
      <button type="button" aria-label={paused ? playLabel : pauseLabel} onClick={() => setPaused(!paused)}
        className="hero-pause motion-reduce:hidden">
        <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
          {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" />}
        </svg>
      </button>
    </div>
  );
}
