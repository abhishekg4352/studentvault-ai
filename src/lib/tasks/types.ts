export interface SimpleTask {
  id: string;
  title: string;
  due_at: string | null;
  status: "pending" | "completed";
  task_date: string; // local YYYY-MM-DD — the day this task instance belongs to
  recurring: "none" | "daily" | "weekly";
  template_id: string | null;
  reminder_fired: boolean;
  done_on: string | null;
  created_at: string;
}

export type RecurringOption = SimpleTask["recurring"];

/** Local date as YYYY-MM-DD. */
export function localDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Local date string n days in the past. */
export function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDateStr(d);
}

/** Build an ISO timestamp for `time` (HH:MM) on `taskDate` (local). */
export function taskTimeToDate(taskDate: string, time: string): string | null {
  const [h, m] = time.split(":").map(Number);
  if (!Number.isInteger(h) || !Number.isInteger(m)) return null;
  const d = new Date(`${taskDate}T00:00:00`);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

/** Extract the HH:MM part (local time) of an ISO timestamp. */
export function timeOfDay(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

/** Rebuild a task's due time on a new date, keeping the time-of-day. */
export function rebuildDueAt(iso: string | null, newDate: string): string | null {
  const time = timeOfDay(iso);
  return time ? taskTimeToDate(newDate, time) : null;
}

/** Whole days between two local YYYY-MM-DD dates (b - a). */
export function daysBetween(a: string, b: string): number {
  const pa = new Date(`${a}T00:00:00`).getTime();
  const pb = new Date(`${b}T00:00:00`).getTime();
  return Math.round((pb - pa) / 86400000);
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}
