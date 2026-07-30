import type { AIProvider } from "./base";

export type { AIProvider } from "./base";
export type { ChatOptions } from "./base";

let provider: AIProvider | null = null;
let providerInit: Promise<AIProvider> | null = null;

/**
 * Lazily initialise the AI provider.
 *
 * Only the selected provider's module is dynamically imported,
 * so the other provider's dependencies (e.g. the OpenAI SDK for
 * Groq) are never loaded into the serverless function.
 */
export async function getProvider(): Promise<AIProvider> {
  if (provider) return provider;
  if (providerInit) return providerInit;

  providerInit = (async () => {
    // Allow forcing a provider via AI_PROVIDER env var: 'groq' or 'ollama'
    const forced = (process.env.AI_PROVIDER || "").toLowerCase();

    if (
      !process.env.GROQ_API_KEY &&
      !process.env.OMNI_API_KEY &&
      !process.env.OLLAMA_HOST &&
      !forced
    ) {
      throw new Error(
        "No AI provider configured. Set GROQ_API_KEY, OMNI_API_KEY, or OLLAMA_HOST, or set AI_PROVIDER."
      );
    }

    if (forced === "ollama") {
      const { OllamaProvider } = await import("./ollama");
      provider = new OllamaProvider();
    } else if (forced === "omniroute") {
      const { OmnirouteProvider } = await import("./omniroute");
      provider = new OmnirouteProvider();
    } else if (forced === "groq") {
      const { GroqProvider } = await import("./groq");
      provider = new GroqProvider();
    } else if (process.env.GROQ_API_KEY) {
      const { GroqProvider } = await import("./groq");
      provider = new GroqProvider();
    } else if (process.env.OMNI_API_KEY) {
      const { OmnirouteProvider } = await import("./omniroute");
      provider = new OmnirouteProvider();
    } else if (process.env.OLLAMA_HOST) {
      const { OllamaProvider } = await import("./ollama");
      provider = new OllamaProvider();
    } else {
      throw new Error(
        "No AI provider configured. Set GROQ_API_KEY, OMNI_API_KEY, or OLLAMA_HOST, or set AI_PROVIDER."
      );
    }

    return provider;
  })();

  return providerInit;
}
