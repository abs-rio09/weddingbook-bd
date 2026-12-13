// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkerView } from "@/components/dashboard/worker-view";
import { dateOffset, mockWorkerCalendar, previewCalendarAction } from "@/lib/mocks/worker-dashboard";
import { getMessages } from "@/lib/i18n/locale";
const today = "2026-12-13";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("worker preview", () => {
  it.each(["en", "bn"] as const)("renders each screen with the %s preview warning", (locale) => {
    const t = getMessages(locale).workerDashboard;
    for (const page of ["dashboard", "jobs", "job", "calendar", "profile"] as const) {
      const view = render(<WorkerView locale={locale} screen={page} today={today} jobId="demo-01" />);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(t.titles[page]);
      expect(screen.getByText(t.preview)).toBeVisible();
      expect(screen.getByRole("main")).toHaveAttribute("lang", locale);
      view.unmount();
    }
  });
  it("keeps calendar shape and blocks unsafe dates/actions", () => {
    const data = mockWorkerCalendar(today);
    expect(Object.keys(data)).toEqual(["workerId", "dates"]);
    expect(data.dates).toHaveLength(90);
    const day = { date: today, kind: "open" as const, allowedActions: ["block_date" as const] };
    expect(previewCalendarAction(day, today)).toBe("block_date");
    expect(previewCalendarAction({ ...day, date: dateOffset(today, 90) }, today)).toBe("block_date");
    for (const date of [dateOffset(today, -1), dateOffset(today, 91)]) expect(previewCalendarAction({ ...day, date }, today)).toBeUndefined();
    for (const kind of ["held", "reserved", "past"] as const) expect(previewCalendarAction({ ...day, kind }, today)).toBeUndefined();
    expect(previewCalendarAction({ ...day, allowedActions: [] }, today)).toBeUndefined();
  });
  it("only toggles local open/blocked days and never calls the API", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    render(<WorkerView locale="en" screen="calendar" today={today} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Block date" }));
    expect(screen.getByRole("status")).toHaveTextContent("not saved");
    await userEvent.setup().click(screen.getByRole("button", { name: "Unblock date" }));
    expect(screen.getByRole("button", { name: "Block date" })).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: dateOffset(today, 3) } });
    expect(screen.getByRole("button", { name: "Read only" })).toBeDisabled();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("validates profile locally without claiming a save", () => {
    render(<WorkerView locale="en" screen="profile" today={today} />);
    fireEvent.change(screen.getByLabelText("Display name"), { target: { value: " " } });
    fireEvent.submit(screen.getByRole("button", { name: "Review changes" }).closest("form")!);
    expect(screen.getByRole("alert")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Display name"), { target: { value: "Demo Editor" } });
    fireEvent.submit(screen.getByRole("button", { name: "Review changes" }).closest("form")!);
    expect(screen.getByRole("status")).toHaveTextContent("not available in preview");
  });
});
