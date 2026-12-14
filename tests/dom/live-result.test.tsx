// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveResult } from "@/components/booking/live-result";
import { TrackFlow } from "@/components/booking/track-flow";
import type { LiveBooking } from "@/lib/booking/live-booking";
import { formatBDT } from "@/lib/format/bdt";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); refresh.mockReset(); });

const booking: LiveBooking = {
  id: "33333333-3333-4333-8333-333333333333", reference: "WB-ABC123", status: "pending_payment", eventDate: "2027-03-01",
  eventType: "holud", eventCity: { nameEn: "Dhaka", nameBn: "ঢাকা" }, worker: { slug: "demo", displayName: "Demo Worker" },
  offer: { title: "Demo package" }, amounts: { totalMinor: "850000", advanceMinor: "255000", balanceMinor: "595000" },
  holdExpiresAt: null, contact: { name: "D***", email: "g***@example.invalid", phone: "***42" },
  payment: { captureStatus: "failed", allocationStatus: "none", refundStatus: "none", reviewRequired: false,
    verifiedAdvanceMinor: "0", outstandingMinor: "850000", allowedActions: ["retry_payment", "check_status"],
    attempts: [{ id: "44444444-4444-4444-8444-444444444444", status: "failed", createdAt: "2027-01-01T00:00:00Z", verifiedAt: null }] },
};

describe("live booking result", () => {
  it("shows no booking for a browser without a booking grant", () => {
    render(<LiveResult locale="en" booking={null} csrf={null} />);
    expect(screen.getByText(/could not find a booking/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Track a booking" })).toHaveAttribute("href", "/booking/track");
  });

  it("shows server state, masked contact and retries through API-19", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ error: { code: "PAYMENT_UNRESOLVED" } }), { status: 409 }));
    vi.stubGlobal("fetch", fetcher);
    const user = userEvent.setup();
    render(<LiveResult locale="en" booking={booking} csrf="g" />);
    expect(screen.getByRole("heading", { name: "Payment did not complete" })).toBeInTheDocument();
    expect(document.body.textContent).toContain(formatBDT("850000", "en"));
    expect(screen.getByText(/g\*\*\*@example.invalid/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try the payment again" }));
    expect(await screen.findByText("A payment for this booking is already being checked.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Check status again" }));
    expect(refresh).toHaveBeenCalled();
  });

  it("never offers payment while a payment is under review or confirmed", () => {
    render(<LiveResult locale="bn" booking={{ ...booking, status: "confirmed", payment: { ...booking.payment!, captureStatus: "validated", allocationStatus: "allocated" } }} csrf="g" />);
    expect(screen.queryByRole("button", { name: "অগ্রিম দিন" })).not.toBeInTheDocument();
    expect(screen.getByText("নিশ্চিত")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "অগ্রিম পাওয়া গেছে, বুকিং নিশ্চিত" })).toBeInTheDocument();
  });
});

describe("live tracking", () => {
  it("requests a code, verifies 8 digits and shows the live booking", async () => {
    const queue = [
      new Response(JSON.stringify({ data: { challengeId: "c" } }), { status: 202 }),
      new Response(JSON.stringify({ data: { bookingId: booking.id, csrfToken: "g" } }), { status: 200 }),
      new Response(JSON.stringify({ data: booking }), { status: 200 }),
    ];
    vi.stubGlobal("fetch", vi.fn(async () => queue.shift()!));
    const user = userEvent.setup();
    render(<TrackFlow locale="en" live={{ preCsrf: "pre" }} />);
    await user.type(screen.getByLabelText("Booking reference"), "WB-ABC123");
    await user.type(screen.getByLabelText("Email used for booking"), "guest@example.invalid");
    await user.click(screen.getByRole("button", { name: "Send code" }));
    await user.type(await screen.findByLabelText("8-digit code"), "12345678");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(await screen.findByRole("heading", { name: "WB-ABC123" })).toBeInTheDocument();
    expect(screen.getByText("Awaiting advance payment")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See payment status" })).toHaveAttribute("href", "/booking/result");
  });
});
