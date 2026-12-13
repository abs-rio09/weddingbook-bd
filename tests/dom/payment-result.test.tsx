// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PaymentResultView, resultState } from "@/components/result/payment-result-view";
import { demoPaymentStates } from "@/lib/mocks/payment";
import { getMessages } from "@/lib/i18n/locale";
import { formatBDT } from "@/lib/format/bdt";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("generic payment result", () => {
  it.each(["en", "bn"] as const)("renders every mock status in %s", (locale) => {
    const t = getMessages(locale).result;
    for (const key of ["pending", "allocated", "failed", "expired", "review"] as const) {
      const payment = demoPaymentStates[key];
      const view = render(<PaymentResultView locale={locale} payment={payment} />);
      expect(screen.getByRole("heading", { name: t.states[key] })).toBeVisible();
      expect(screen.getByText(t.preview)).toBeVisible();
      // Preserve the formatter's NBSP: assert exact money text, not normalized spaces.
      const exact = { normalizer: (text: string) => text };
      expect(screen.getByText(formatBDT(payment.verifiedAdvanceMinor, locale), exact)).toBeVisible();
      expect(screen.getByText(formatBDT(payment.outstandingMinor, locale), exact)).toBeVisible();
      view.unmount();
    }
  });
  it("never infers allocation from capture alone; review wins", () => {
    expect(resultState({ ...demoPaymentStates.pending, captureStatus: "validated" })).toBe("pending");
    expect(resultState({ ...demoPaymentStates.allocated, reviewRequired: true })).toBe("review");
    expect(resultState({ ...demoPaymentStates.allocated, captureStatus: "failed" })).toBe("review");
  });
  it("respects allowed actions and never starts a real retry", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const { rerender } = render(<PaymentResultView locale="en" payment={demoPaymentStates.failed} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Retry payment" }));
    expect(screen.getByRole("status")).toHaveTextContent("Not available in preview");
    expect(fetch).not.toHaveBeenCalled();
    rerender(<PaymentResultView locale="en" payment={{ ...demoPaymentStates.failed, reviewRequired: true }} />);
    expect(screen.queryByRole("button", { name: "Retry payment" })).not.toBeInTheDocument();
    rerender(<PaymentResultView locale="en" payment={{ ...demoPaymentStates.failed, allowedActions: [] }} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
