import { TIMER_TICK_MS } from "@/lib/quiz/constants";

export interface CountdownHandle {
  getRemaining(): number;
  cancel(): void;
}

export function createCountdown(
  seconds: number,
  onExpire: () => void
): CountdownHandle {
  const startedAt = Date.now();
  const totalMs = seconds * 1000;
  let cancelled = false;

  const id = setInterval(() => {
    if (cancelled) return;
    const elapsed = Date.now() - startedAt;
    if (elapsed >= totalMs) {
      cancelled = true;
      clearInterval(id);
      onExpire();
    }
  }, TIMER_TICK_MS);

  return {
    getRemaining: () => {
      if (cancelled) return 0;
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      return remaining;
    },
    cancel: () => {
      if (cancelled) return;
      cancelled = true;
      clearInterval(id);
    },
  };
}

export function formatTimeRemaining(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
