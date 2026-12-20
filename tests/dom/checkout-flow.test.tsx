// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CheckoutFlow } from "@/components/booking/checkout-flow";
import { findMockCheckout, isBdMobile, isEmail, remainingMinor } from "@/lib/catalog/mock-checkout";
import { formatBDT } from "@/lib/format/bdt";
import { mockWorkerDetail } from "@/lib/mocks/catalog";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const context = findMockCheckout(mockWorkerDetail.offers[0].id)!;

describe("mock checkout helpers", () => {
  it("finds active offers with only available mock dates", () => {
    expect(context.dates).toEqual(["2027-01-15", "2027-01-17", "2027-01-18"]);
    expect(findMockCheckout("missing")).toBeNull();
  });
  it("computes the remaining balance exactly and validates contacts", () => {
    expect(remainingMinor("850000", "255000")).toBe("595000");
    expect(() => remainingMinor("1", "2")).toThrow(RangeError);
    expect(isBdMobile("01712-345678")).toBe(true);
    expect(isBdMobile("+8801712345678")).toBe(true);
    expect(isBdMobile("01212345678")).toBe(false);
    expect(isEmail("demo@example.test")).toBe(true);
    expect(isEmail("demo@")).toBe(false);
  });
});

describe("checkout flow", () => {
  it("walks date → details → code → summary → confirmation with validation and focus", async () => {
    const user = userEvent.setup();
    render(<CheckoutFlow locale="en" context={context} />);
    expect(document.body.textContent).toContain(formatBDT("595000", "en"));

    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByLabelText("Event date")).toHaveAccessibleDescription("Please choose an available date.");
    await user.selectOptions(screen.getByLabelText("Event date"), "2027-01-15");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("heading", { level: 2, name: "Your details" })).toHaveFocus();

    await user.type(screen.getByLabelText("Full name"), "Demo Guest");
    await user.type(screen.getByLabelText("Email"), "bad");
    await user.type(screen.getByLabelText("Mobile number"), "01712345678");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByLabelText("Email")).toHaveFocus();
    await user.clear(screen.getByLabelText("Email"));
    await user.type(screen.getByLabelText("Email"), "guest@example.test");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("We would send a 6-digit code to guest@example.test.")).toBeInTheDocument();
    await user.type(screen.getByLabelText("6-digit code"), "000000");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(screen.getByText("That code is not correct.")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("6-digit code"));
    await user.type(screen.getByLabelText("6-digit code"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    await user.click(screen.getByRole("button", { name: /Pay advance/ }));
    expect(screen.getByRole("status")).toHaveTextContent("No booking was created");
    expect(screen.getByRole("link", { name: "Track a booking" })).toHaveAttribute("href", "/booking/track");
    expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent("Confirmation");
  });

  it("goes back without losing entered values and renders Bangla", async () => {
    const user = userEvent.setup();
    render(<CheckoutFlow locale="bn" context={context} />);
    await user.selectOptions(screen.getByLabelText("অনুষ্ঠানের তারিখ"), "2027-01-17");
    await user.click(screen.getByRole("button", { name: "পরের ধাপ" }));
    await user.click(screen.getByRole("button", { name: "আগের ধাপ" }));
    expect(screen.getByLabelText("অনুষ্ঠানের তারিখ")).toHaveValue("2027-01-17");
    expect(document.body.textContent).toContain(formatBDT("255000", "bn"));
  });

  it("blocks booking when no dates are published", () => {
    render(<CheckoutFlow locale="en" context={{ ...context, dates: [] }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("no published dates");
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
  });
});

describe("live checkout flow", () => {
  const live = { preCsrf: "pre", eventCityId: "11111111-1111-4111-8111-111111111111", offerId: context.offer.id };
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

  it("shows the server quote, an 8-digit code, address and terms, then the API error", async () => {
    const fetcher = vi.fn(async (path: string) => {
      if (path === "/api/v1/checkout/quote") return json(200, { data: { available: true, offerVersion: 1, policyId: live.eventCityId, totalMinor: "1000000", advanceMinor: "300000", balanceMinor: "700000" } });
      if (path === "/api/v1/guest/challenges") return json(202, { data: { challengeId: "c" } });
      if (path === "/api/v1/guest/challenges/c/verify") return json(200, { data: { csrfToken: "g" } });
      return json(409, { error: { code: "DATE_UNAVAILABLE" } });
    });
    vi.stubGlobal("fetch", fetcher);
    const user = userEvent.setup();
    render(<CheckoutFlow locale="en" context={context} live={live} />);
    expect(screen.getByRole("note")).toHaveTextContent("fake gateway");
    await user.selectOptions(screen.getByLabelText("Event date"), "2027-01-15");
    await user.selectOptions(screen.getByLabelText("Event type"), "holud");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect((await screen.findByText(/Advance now \(server quote\)/)).textContent).toContain(formatBDT("300000", "en"));

    await user.type(screen.getByLabelText("Full name"), "Demo Guest");
    await user.type(screen.getByLabelText("Email"), "guest@example.invalid");
    await user.type(screen.getByLabelText("Mobile number"), "01712345678");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByLabelText("Event address")).toHaveAccessibleDescription("Please enter the event address.");
    await user.type(screen.getByLabelText("Event address"), "Dhaka");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await user.type(await screen.findByLabelText("8-digit code"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(screen.getByLabelText("8-digit code")).toHaveAccessibleDescription(/That code is not correct\./);
    await user.type(screen.getByLabelText("8-digit code"), "78");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    await user.click(await screen.findByRole("button", { name: "Book and pay advance" }));
    expect(screen.getByText("Please accept the terms to continue.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(/I accept the demo terms/));
    await user.click(screen.getByRole("button", { name: "Book and pay advance" }));
    expect(await screen.findByText("This date is no longer available. Please choose another date.")).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledTimes(4);
  });

  it("lets a signed-in customer book without an email code, prefilled from the profile", async () => {
    const calls: Array<{ path: string; headers: Record<string, string> }> = [];
    const fetcher = vi.fn(async (path: string, init: RequestInit) => {
      calls.push({ path, headers: init.headers as Record<string, string> });
      if (path === "/api/v1/checkout/quote") return json(200, { data: { available: true, offerVersion: 1, policyId: live.eventCityId, totalMinor: "1000000", advanceMinor: "300000", balanceMinor: "700000" } });
      if (path === "/api/v1/bookings") return json(201, { data: { id: "33333333-3333-4333-8333-333333333333", reference: "WB-CUST" } });
      return json(503, { error: { code: "SERVICE_UNAVAILABLE" } });
    });
    vi.stubGlobal("fetch", fetcher);
    const user = userEvent.setup();
    render(<CheckoutFlow locale="en" context={context} live={{ ...live, actor: "customer", prefill: { name: "Rahim", phone: "01712345678" } }} />);
    expect(screen.getByText(/no email code is needed/)).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).not.toContain("Verify");
    expect(screen.getByText(/Step 1 of 4/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Event date"), "2027-01-15");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByLabelText("Full name")).toHaveValue("Rahim");
    expect(screen.getByLabelText("Mobile number")).toHaveValue("01712345678");
    await user.type(screen.getByLabelText("Email"), "rahim@example.invalid");
    await user.type(screen.getByLabelText("Event address"), "Dhaka");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("button", { name: "Book and pay advance" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
    await user.click(screen.getByLabelText(/I accept the demo terms/));
    await user.click(screen.getByRole("button", { name: "Book and pay advance" }));
    expect(await screen.findByRole("link", { name: "Go to My bookings" })).toHaveAttribute("href", "/dashboard/bookings");
    expect(calls.map((c) => c.path)).not.toContain("/api/v1/guest/challenges");
    const book = calls.find((c) => c.path === "/api/v1/bookings")!;
    expect(book.headers["X-WB-Actor-Mode"]).toBe("customer");
    expect(book.headers["X-CSRF-Token"]).toBeUndefined();
  });
});
