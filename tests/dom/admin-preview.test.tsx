// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { AdminView } from "@/components/admin/admin-view";
import { getMessages } from "@/lib/i18n/locale";
import { demoCases } from "@/lib/mocks/admin";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
beforeAll(() => {
  const proto = HTMLDialogElement.prototype;
  if (!proto.showModal) proto.showModal = function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
  if (!proto.close) proto.close = function (this: HTMLDialogElement) { this.removeAttribute("open"); };
});

describe("admin mock workspace", () => {
  it.each(["en", "bn"] as const)("labels all seven %s screens as preview", (locale) => {
    const t = getMessages(locale).adminDashboard;
    for (const section of ["overview", "workers", "catalog", "bookings", "payments", "reviews", "audit"] as const) {
      const view = render(<AdminView locale={locale} screen={section} />);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(t.titles[section]);
      expect(screen.getByText(t.preview)).toBeVisible();
      if (section !== "overview") expect(screen.getAllByRole("columnheader").every((node) => node.getAttribute("scope") === "col")).toBe(true);
      view.unmount();
    }
  });
  it("shows all eight review reasons without financial override controls", () => {
    render(<AdminView locale="en" screen="payments" />);
    const table = within(screen.getByRole("table"));
    for (const item of demoCases) expect(table.getByText(getMessages("en").adminDashboard.reasons[item.reason!])).toBeVisible();
    expect(demoCases).toHaveLength(8);
    expect(screen.queryByRole("button", { name: /force confirm|mark refunded/i })).not.toBeInTheDocument();
  });
  it("recheck, refund and resolve only disclose unavailable actions", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    render(<AdminView locale="en" screen="payments" />);
    const user = userEvent.setup();
    for (const action of ["Recheck", "Request refund", "Resolve"]) {
      await user.click(within(screen.getByRole("table")).getByRole("button", { name: `${action}: DEMO-C1` }));
      expect(screen.getByRole("dialog")).toHaveTextContent("Not available in preview");
      await user.click(screen.getByRole("button", { name: "Close" }));
    }
    expect(fetch).not.toHaveBeenCalled();
  });
});
