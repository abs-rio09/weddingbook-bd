/** Fictional guest bookings for the tracking preview. Not real people or payments. */
export type MockBooking = Readonly<{
  reference: string; email: string; status: "pending_payment" | "confirmed" | "cancelled" | "completed";
  service: string; worker: string; date: string; paidMinor: string; dueMinor: string;
}>;

export const mockBookings: readonly MockBooking[] = [
  { reference: "WB-DEMO-BD58", email: "guest@example.test", status: "confirmed", service: "Basic package",
    worker: "Ayaan Demo", date: "2027-01-15", paidMinor: "255000", dueMinor: "595000" },
  { reference: "WB-DEMO-510A", email: "guest@example.test", status: "pending_payment", service: "Basic package",
    worker: "Nusrat Sample", date: "2027-01-17", paidMinor: "0", dueMinor: "900000" },
];

export const PREVIEW_TRACK_CODE = "123456";

/** Same generic failure for unknown reference, wrong email or wrong code (no enumeration). */
export function verifyMockTracking(reference: string, email: string, code: string): MockBooking | null {
  const ref = reference.trim().toUpperCase();
  const mail = email.trim().toLowerCase();
  const booking = mockBookings.find((item) => item.reference === ref && item.email === mail);
  return booking && code.trim() === PREVIEW_TRACK_CODE ? booking : null;
}
