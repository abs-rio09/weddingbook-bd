export type WorkerScreen = "dashboard" | "jobs" | "job" | "calendar" | "profile";
// API-30 also accepts a defensive, read-only `past` kind.
export type WorkerDay = {
  date: string;
  kind: "open" | "blocked" | "held" | "reserved" | "past";
  allowedActions: ("block_date" | "unblock_date")[];
};
export type WorkerCalendar = { workerId: string; dates: WorkerDay[] };
