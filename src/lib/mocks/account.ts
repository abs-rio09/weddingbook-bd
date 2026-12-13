export const demoAccount = {
  name: { en: "Demo Customer", bn: "নমুনা গ্রাহক" },
  email: "customer@example.invalid",
};
export const demoAccountBookings = [
  { id: "DEMO-ACCOUNT-01", service: { en: "Demo photography", bn: "নমুনা ফটোগ্রাফি" }, date: "2027-02-12", status: "confirmed", totalMinor: "2000000", advanceMinor: "600000" },
  { id: "DEMO-ACCOUNT-02", service: { en: "Demo decoration", bn: "নমুনা সাজসজ্জা" }, date: "2027-02-20", status: "pending_payment", totalMinor: "3000000", advanceMinor: "0" },
] as const;
