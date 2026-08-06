/**
 * Shared in-app sound helper (Web Audio API — no audio assets needed).
 * Plays short synthesized chimes. Safe to call from any client component.
 */

type SoundCtx = typeof AudioContext;

function getCtx(): SoundCtx | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext: SoundCtx }).webkitAudioContext;
  return Ctx ?? null;
}

/**
 * Play a chime made of the given frequencies (Hz), each 0.18s apart,
 * with a soft envelope. The context is closed after playback so we don't
 * exhaust the browser's live AudioContext limit (Chrome allows ~6).
 */
export function playChime(frequencies: number[]) {
  try {
    const Ctx = getCtx();
    if (!Ctx) return;
    const ctx = new Ctx();
    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
      osc.start(start);
      osc.stop(start + 0.45);
    });
    const lastStop = ctx.currentTime + (frequencies.length - 1) * 0.18 + 0.5;
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, lastStop * 1000);
  } catch {
    // audio not available — ignore
  }
}

/** Soft double-beep — the classic "all done" chime. */
export function playCompletionSound() {
  playChime([880, 1174.66]);
}

/** Three rising notes — used for task reminder alerts. */
export function playReminderSound() {
  playChime([523.25, 659.25, 783.99]);
}
