/**
 * Centralized logger for StudentVault AI.
 *
 * In production, logs are emitted via console.error so they are picked up
 * by the platform's monitoring (Vercel Logs, CloudWatch, etc.).
 * Swap the implementation here to integrate Sentry, DataDog, etc. — no
 * other file needs to change.
 */

const IS_DEV = process.env.NODE_ENV === "development";

export function logError(context: string, error: unknown, ...extra: unknown[]): void {
  if (IS_DEV) {
    console.error(`[${context}]`, error, ...extra);
  } else {
    // In production, structured JSON logging for log aggregation
    console.error(
      JSON.stringify({
        level: "error",
        context,
        message: error instanceof Error ? error.message : String(error),
        ...(error instanceof Error && { stack: error.stack }),
        ...(extra.length > 0 && { extra }),
      })
    );
  }
}
