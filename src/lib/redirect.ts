const SAFE_REDIRECT_PATHS = new Set([
  "/dashboard",
  "/workspace",
  "/vault",
  "/papers",
  "/profile",
  "/settings",
  "/",
]);

export function safeRedirect(raw: string | null): string {
  if (!raw) return "/dashboard";
  // Accept exact safe paths or paths that start with a safe prefix + "/"
  if (SAFE_REDIRECT_PATHS.has(raw)) return raw;
  for (const prefix of SAFE_REDIRECT_PATHS) {
    if (prefix !== "/" && raw.startsWith(prefix + "/")) {
      return raw;
    }
  }
  return "/dashboard";
}
