// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeroStage } from "@/components/home/hero-stage";
import { Tilt } from "@/components/home/tilt";
import { Button } from "@/components/ui/button";

let reduced = false;
beforeEach(() => {
  reduced = false;
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function movePointer(target: Element, pointerType: string) {
  vi.spyOn(target, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 100));
  // jsdom has no PointerEvent fields, so set them on a mouse event.
  const event = new MouseEvent("pointermove", { bubbles: true, clientX: 200, clientY: 0 });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(target, event);
}

describe("home motion", () => {
  it("pauses and resumes the hero from one labelled button", async () => {
    const user = userEvent.setup();
    const { container } = render(<HeroStage pauseLabel="Pause" playLabel="Play"><p>Scene</p></HeroStage>);
    expect(container.firstElementChild).toHaveAttribute("data-motion", "running");
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(container.firstElementChild).toHaveAttribute("data-motion", "paused");
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(container.firstElementChild).toHaveAttribute("data-motion", "running");
  });

  it("stops the hero while it is off-screen", () => {
    let report: (entries: { isIntersecting: boolean }[]) => void = () => {};
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: typeof report) { report = callback; }
      observe() {}
      disconnect() {}
    });
    const { container } = render(<HeroStage pauseLabel="Pause" playLabel="Play">Scene</HeroStage>);
    act(() => report([{ isIntersecting: false }]));
    expect(container.firstElementChild).toHaveAttribute("data-motion", "paused");
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("tilts for a mouse and settles when it leaves", () => {
    const { container } = render(<Tilt>Card</Tilt>);
    const card = container.firstElementChild as HTMLElement;
    movePointer(card, "mouse");
    expect(card.style.getPropertyValue("--ry")).toBe("7.0deg");
    expect(card.style.getPropertyValue("--rx")).toBe("6.0deg");
    fireEvent.pointerLeave(card);
    expect(card.style.getPropertyValue("--ry")).toBe("");
  });

  it("stays flat for touch and reduced motion", () => {
    const { container } = render(<Tilt>Card</Tilt>);
    const card = container.firstElementChild as HTMLElement;
    movePointer(card, "touch");
    reduced = true;
    movePointer(card, "mouse");
    expect(card.style.getPropertyValue("--ry")).toBe("");
  });

  it("shows a decorative spinner only while a button is loading", () => {
    const { container, rerender } = render(<Button>Save</Button>);
    expect(container.querySelector(".btn-spinner")).toBeNull();
    rerender(<Button loading>Save</Button>);
    expect(container.querySelector(".btn-spinner")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("button")).toBeDisabled();
  });
});
