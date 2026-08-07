import { createRoute, RATE_LIMITS } from "@/lib/api";
import { getProvider } from "@/lib/ai/providers";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL_ENV_BY_PROVIDER: Record<string, { label: string; env: string; fallback: string }> = {
  openai: { label: "OpenAI-compatible", env: "OPENAI_MODEL", fallback: "gpt-4o-mini" },
  groq: { label: "Groq", env: "GROQ_MODEL", fallback: "llama-3.3-70b-versatile" },
  ollama: { label: "Ollama", env: "OLLAMA_MODEL", fallback: "llama3.1:8b" },
};

/**
 * GET /api/chat/provider — which AI provider and model are serving requests.
 *
 * Now requires authentication: the response names the configured provider and
 * model, which is infrastructure detail that should not be readable
 * anonymously.
 *
 * Note the label reflects the *first* provider in the fallback chain, which is
 * not necessarily the one that served any given request.
 */
export const GET = createRoute({
  rateLimit: RATE_LIMITS.standard,
  handler: async () => {
    try {
      const provider = await getProvider();
      const known = MODEL_ENV_BY_PROVIDER[provider.id];

      const label = known
        ? `${known.label} - ${process.env[known.env] || known.fallback}`
        : `${provider.id} - unknown`;

      return jsonOk({ label });
    } catch {
      // No provider configured is a valid state for the caller to render.
      return jsonOk({ label: null });
    }
  },
});
