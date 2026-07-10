import { AIProvider } from "./base";
import { OllamaProvider } from "./ollama";
import { GroqProvider } from "./groq";

export type { AIProvider } from "./base";
export type { ChatOptions } from "./base";

let provider: AIProvider | null = null;

export function getProvider(): AIProvider {
  if (provider) return provider;

  if (!process.env.GROQ_API_KEY && !process.env.OLLAMA_HOST) {
    throw new Error("No AI provider configured. Set GROQ_API_KEY or OLLAMA_HOST.");
  }

  // Prefer GROQ if API key is configured, otherwise fall back to Ollama
  if (process.env.GROQ_API_KEY) {
    provider = new GroqProvider();
  } else {
    provider = new OllamaProvider();
  }

  return provider;
}
