// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/site-header";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { Toast } from "@/components/ui/toast";

afterEach(cleanup);

beforeAll(() => {
  // jsdom may lack modal dialog methods; emulate only the open flag.
  const proto = HTMLDialogElement.prototype;
  if (!proto.showModal) proto.showModal = function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
  if (!proto.close) proto.close = function (this: HTMLDialogElement) { this.removeAttribute("open"); };
});

describe("site header", () => {
  it("toggles the mobile menu, closes on Escape and returns focus", async () => {
    const user = userEvent.setup();
    render(<SiteHeader locale="en" />);
    const toggle = screen.getByRole("button", { name: "Menu" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveTextContent("Close menu");
    await user.click(screen.getByRole("link", { name: "Find workers" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    await user.keyboard("{Escape}");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });
});

describe("form controls", () => {
  it("associates label, hint and error text", () => {
    render(<Input id="email" label="Email" hint="Used for the code" error="Invalid email" />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAccessibleDescription("Used for the code Invalid email");
    expect(input).toBeInvalid();
  });
});

describe("pagination", () => {
  it("moves one page per click and disables the edges", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const props = { label: "Pages", previousLabel: "Previous", nextLabel: "Next", currentLabel: "Page 1 of 2", onPageChange };
    const { rerender } = render(<Pagination page={1} pageCount={2} {...props} />);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    rerender(<Pagination page={2} pageCount={2} {...props} />);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });
});

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" onClick={() => setOpen(true)}>Open</button>
    <Modal id="confirm" open={open} title="Confirm" closeLabel="Close" onDismiss={() => setOpen(false)}><p>Body</p></Modal>
  </>;
}

describe("modal and toast", () => {
  it("locks scroll while open, dismisses on cancel and restores focus", async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    const opener = screen.getByRole("button", { name: "Open" });
    await user.click(opener);
    const dialog = document.getElementById("confirm") as HTMLDialogElement;
    expect(dialog).toHaveAttribute("open");
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(dialog).not.toHaveAttribute("open");
    expect(document.body.style.overflow).toBe("");
    expect(opener).toHaveFocus();
  });

  it("keeps toasts until dismissed and announces errors as alerts", async () => {
    const onDismiss = vi.fn();
    render(<Toast tone="error" message="Payment failed" dismissLabel="Dismiss" onDismiss={onDismiss} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Payment failed");
    await userEvent.setup().click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
