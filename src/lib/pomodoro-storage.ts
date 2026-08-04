// Shared localStorage schema + helpers for the Pomodoro timer and the
// dashboard widget, so both read (and the timer writes) the same data.

export const POMODORO_STORAGE_KEY = "studentvault-pomodoro";

/** Custom event fired by the timer whenever it writes to storage, so the
 *  dashboard widget can update instantly (the native `storage` event only
 *  fires in *other* tabs). */
export const POMODORO_UPDATED_EVENT = "studentvault:pomodoro-updated";

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number; // pomodoros before a long break
  soundOn: boolean;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
}

export const DEFAULT_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  soundOn: true,
  autoStartBreaks: true,
  autoStartFocus: false,
};

export interface PersistedPomodoroState {
  settings: PomodoroSettings;
  completedToday: number;
  date: string;
}

/** Read persisted state, resetting the daily counter on a new day. */
export function loadPersistedPomodoro(): PersistedPomodoroState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(POMODORO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedPomodoroState;
    if (parsed.date !== new Date().toDateString()) {
      // New day — reset the daily counter (keep settings).
      return { ...parsed, completedToday: 0, date: new Date().toDateString() };
    }
    return parsed;
  } catch {
    return null;
  }
}

/** Today's completed pomodoro count (0 when nothing stored / new day). */
export function readCompletedToday(): number {
  return loadPersistedPomodoro()?.completedToday ?? 0;
}

export const POMODORO_DAILY_GOAL = 8;

export function notifyPomodoroUpdated() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(POMODORO_UPDATED_EVENT));
}
