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
    if (!process.env.GROQ_API_KEY && !process.env.OLLAMA_HOST) {
      throw new Error("No AI provider configured. Set GROQ_API_KEY or OLLAMA_HOST.");
    }

    if (process.env.GROQ_API_KEY) {
      const { GroqProvider } = await import("./groq");
      provider = new GroqProvider();
    } else {
      const { OllamaProvider } = await import("./ollama");
      provider = new OllamaProvider();
    }

    return provider;
  })();

  return providerInit;
}
