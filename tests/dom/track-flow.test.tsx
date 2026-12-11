// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { TrackFlow } from "@/components/booking/track-flow";
import { verifyMockTracking } from "@/lib/mocks/bookings";

afterEach(cleanup);

describe("mock tracking verification", () => {
  it("normalizes reference/email and fails the same way for every mismatch", () => {
    expect(verifyMockTracking(" wb-demo-bd58 ", "GUEST@example.test", "123456")?.status).toBe("confirmed");
    expect(verifyMockTracking("WB-DEMO-BD58", "other@example.test", "123456")).toBeNull();
    expect(verifyMockTracking("WB-NOPE", "guest@example.test", "123456")).toBeNull();
    expect(verifyMockTracking("WB-DEMO-BD58", "guest@example.test", "000000")).toBeNull();
  });
});

describe("tracking flow", () => {
  async function requestCode(reference: string) {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Booking reference"), reference);
    await user.type(screen.getByLabelText("Email used for booking"), "guest@example.test");
    await user.click(screen.getByRole("button", { name: "Send code" }));
    return user;
  }

  it("requires both fields before sending a code", async () => {
    render(<TrackFlow locale="en" />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Send code" }));
    expect(screen.getByLabelText("Booking reference")).toHaveAccessibleDescription("Please fill in this field.");
  });

  it("gives the same generic response for unknown references", async () => {
    render(<TrackFlow locale="en" />);
    const user = await requestCode("WB-NOPE");
    expect(screen.getByRole("status")).toHaveTextContent("If these details match a booking");
    expect(screen.getByRole("status")).toHaveFocus();
    await user.type(screen.getByLabelText("6-digit code"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(screen.getByLabelText("6-digit code")).toHaveAccessibleDescription(/incorrect or has expired/);
  });

  it("shows the booking status after a correct code and can restart", async () => {
    render(<TrackFlow locale="en" />);
    const user = await requestCode("WB-DEMO-BD58");
    await user.type(screen.getByLabelText("6-digit code"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(screen.getByRole("heading", { name: "WB-DEMO-BD58" })).toHaveFocus();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "WB-DEMO-BD58" }).closest("section")).not.toHaveTextContent("guest@example.test");
    await user.click(screen.getByRole("button", { name: "Start again" }));
    expect(screen.getByLabelText("Booking reference")).toHaveValue("");
  });

  it("renders Bangla labels", () => {
    render(<TrackFlow locale="bn" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("বুকিং ট্র্যাক করুন");
  });
});
