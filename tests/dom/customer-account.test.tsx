// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CustomerProfileForm } from "@/components/customer/customer-profile-form";
import { LiveAuthForm } from "@/components/customer/live-auth-form";

const replace = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); replace.mockReset(); refresh.mockReset(); });

function stubFetch(status: number, body: unknown) {
  const fetcher = vi.fn(async () => new Response(status === 204 ? null : JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

describe("live sign-in form", () => {
  it("validates before calling the API and focuses the first bad field", async () => {
    const fetcher = stubFetch(200, {});
    render(<LiveAuthForm locale="en" screen="login" />);
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByLabelText("Email")).toHaveFocus();
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("signs in and goes to the landing path the server returned", async () => {
    const fetcher = stubFetch(200, { data: { role: "customer", aal: "aal1", next: "/dashboard/bookings" } });
    render(<LiveAuthForm locale="en" screen="login" />);
    await userEvent.type(screen.getByLabelText("Email"), "c@example.invalid");
    await userEvent.type(screen.getByLabelText("Password"), "LocalOnly-Pass-1");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(fetcher).toHaveBeenCalledWith("/api/v1/auth/login", expect.objectContaining({ method: "POST" }));
    expect(replace).toHaveBeenCalledWith("/dashboard/bookings");
    expect(refresh).toHaveBeenCalled();
  });

  it("shows one generic message for wrong credentials and clears the password", async () => {
    stubFetch(401, { error: { code: "AUTH_REQUIRED" } });
    render(<LiveAuthForm locale="en" screen="login" />);
    await userEvent.type(screen.getByLabelText("Email"), "c@example.invalid");
    await userEvent.type(screen.getByLabelText("Password"), "wrong-password");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/not correct/);
    expect(screen.getByLabelText("Password")).toHaveValue("");
    expect(replace).not.toHaveBeenCalled();
  });

  it("answers signup and reset with the same neutral confirmation", async () => {
    const fetcher = stubFetch(202, { data: { accepted: true } });
    render(<LiveAuthForm locale="en" screen="register" />);
    await userEvent.type(screen.getByLabelText("Display name"), "Rahim");
    await userEvent.type(screen.getByLabelText("Email"), "r@example.invalid");
    await userEvent.type(screen.getByLabelText(/^Password/), "short");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(fetcher).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText(/^Password/), "-long-enough");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("status")).toHaveTextContent(/If this email can be used/);
    const body = JSON.parse(String(((fetcher.mock.calls[0] as unknown[])[1] as RequestInit).body));
    expect(body).toEqual({ email: "r@example.invalid", password: "short-long-enough", displayName: "Rahim" });
  });
});

describe("customer profile form", () => {
  const profile = { displayName: "Rahim", phone: "01712345678", updatedAt: "2027-01-01T00:00:00.000Z" };

  it("sends only changed fields with expectedUpdatedAt, and an empty phone as null", async () => {
    const fetcher = stubFetch(200, { data: { ...profile, phone: null, updatedAt: "2027-01-02T00:00:00.000Z" } });
    render(<CustomerProfileForm locale="en" profile={profile} />);
    await userEvent.clear(screen.getByLabelText("Mobile number (optional)"));
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByText("Profile saved.")).toBeInTheDocument();
    const init = (fetcher.mock.calls[0] as unknown[])[1] as RequestInit;
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({ expectedUpdatedAt: profile.updatedAt, phone: null });
  });

  it("explains a concurrent change (409)", async () => {
    stubFetch(409, { error: { code: "PROFILE_CHANGED" } });
    render(<CustomerProfileForm locale="en" profile={profile} />);
    await userEvent.type(screen.getByLabelText("Display name"), " Uddin");
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/changed somewhere else/);
  });

  it("rejects a malformed phone without calling the API", async () => {
    const fetcher = stubFetch(200, {});
    render(<CustomerProfileForm locale="en" profile={profile} />);
    await userEvent.clear(screen.getByLabelText("Mobile number (optional)"));
    await userEvent.type(screen.getByLabelText("Mobile number (optional)"), "12-34");
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(screen.getByLabelText("Mobile number (optional)")).toHaveFocus();
    expect(fetcher).not.toHaveBeenCalled();
  });
});
