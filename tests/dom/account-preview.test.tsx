// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountView } from "@/components/account/account-view";
import { getMessages } from "@/lib/i18n/locale";
import { demoAccountBookings } from "@/lib/mocks/account";
import { formatBDT } from "@/lib/format/bdt";
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("account preview", () => {
  it.each(["en", "bn"] as const)("renders all five views and exact mock amounts (%s)", (locale) => {
    const t = getMessages(locale).account;
    for (const page of ["login", "register", "forgot", "bookings", "profile"] as const) {
      const view = render(<AccountView locale={locale} screen={page} />);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(t.titles[page]);
      expect(screen.getByText(t.preview)).toBeVisible();
      if (page === "bookings") expect(screen.getByText(formatBDT(demoAccountBookings[0].totalMinor, locale), { normalizer: (text) => text })).toBeVisible();
      view.unmount();
    }
  });
  it.each(["login", "register", "forgot", "profile"] as const)("validates %s without network or storage writes", (page) => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const storage = vi.spyOn(Storage.prototype, "setItem");
    const t = getMessages("en").account;
    render(<AccountView locale="en" screen={page} />);
    const submit = screen.getByRole("button", { name: t.submit[page] });
    const name = screen.queryByLabelText(t.fields.name);
    if (name) fireEvent.change(name, { target: { value: " " } });
    fireEvent.submit(submit.closest("form")!);
    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
    expect(name ?? screen.getByLabelText(t.fields.email)).toHaveFocus();
    if (name) fireEvent.change(name, { target: { value: "Demo Guest" } });
    const email = screen.getByLabelText(t.fields.email);
    if (page === "profile") expect(email).toHaveAttribute("readonly");
    else {
      fireEvent.change(email, { target: { value: "bad-address" } });
      fireEvent.submit(submit.closest("form")!);
      expect(screen.getByText(t.errors.email)).toBeVisible();
      fireEvent.change(email, { target: { value: "demo@example.invalid" } });
    }
    const password = screen.queryByLabelText(t.fields.password);
    if (password) fireEvent.change(password, { target: { value: "demo-only-value" } });
    fireEvent.submit(submit.closest("form")!);
    expect(screen.getByRole("status")).toHaveTextContent(t.inactive);
    if (password) expect(password).toHaveValue("");
    expect(fetch).not.toHaveBeenCalled(); expect(storage).not.toHaveBeenCalled();
  });
});
