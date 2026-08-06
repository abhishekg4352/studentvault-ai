import type { ChatMessage } from "@/types/chat";
import type { AIProvider, ChatOptions } from "./base";

export type { AIProvider } from "./base";
export type { ChatOptions } from "./base";

let provider: AIProvider | null = null;
let providerInit: Promise<AIProvider> | null = null;

type ProviderName = "openai" | "groq" | "omniroute" | "ollama";

class FallbackProvider implements AIProvider {
  readonly id: string;

  constructor(private readonly providers: AIProvider[]) {
    this.id = providers[0]?.id ?? "fallback";
  }

  async *chat(
    messages: ChatMessage[],
    options?: ChatOptions
  ): AsyncIterable<string> {
    const failures: string[] = [];

    for (const current of this.providers) {
      let yielded = false;

      try {
        for await (const delta of current.chat(messages, options)) {
          yielded = true;
          yield delta;
        }
        return;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        failures.push(`${current.id}: ${message}`);

        if (yielded) {
          throw new Error(message);
        }
      }
    }

    throw new Error(
      `All configured AI providers failed. ${failures.join(" | ")}`
    );
  }
}

function addProviderName(
  names: ProviderName[],
  seen: Set<ProviderName>,
  name: ProviderName
) {
  if (seen.has(name)) return;
  seen.add(name);
  names.push(name);
}

function configuredProviderNames(): ProviderName[] {
  const names: ProviderName[] = [];
  const seen = new Set<ProviderName>();

  const forced = (process.env.AI_PROVIDER || "").toLowerCase();
  if (
    forced === "openai" ||
    forced === "groq" ||
    forced === "omniroute" ||
    forced === "ollama"
  ) {
    addProviderName(names, seen, forced as ProviderName);
  }

  // Primary order requested: Groq -> Ollama -> OpenAI -> OmniRoute
  if (process.env.GROQ_API_KEY) addProviderName(names, seen, "groq");
  if (process.env.OLLAMA_HOST || process.env.OLLAMA_BASE_URL) {
    addProviderName(names, seen, "ollama");
  }
  if (process.env.OPENAI_API_KEY) {
    addProviderName(names, seen, "openai");
  }
  if (process.env.OMNI_API_KEY) addProviderName(names, seen, "omniroute");

  return names;
}

async function createProvider(name: ProviderName): Promise<AIProvider> {
  if (name === "openai") {
    const { OpenAiProvider } = await import("./openai");
    return new OpenAiProvider();
  }
  if (name === "groq") {
    const { GroqProvider } = await import("./groq");
    return new GroqProvider();
  }
  if (name === "omniroute") {
    const { OmnirouteProvider } = await import("./omniroute");
    return new OmnirouteProvider();
  }

  const { OllamaProvider } = await import("./ollama");
  return new OllamaProvider();
}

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
    const providerNames = configuredProviderNames();

    if (providerNames.length === 0) {
      throw new Error(
        "No AI provider configured. Set OPENAI_API_KEY, GROQ_API_KEY, OMNI_API_KEY, OLLAMA_HOST, or set AI_PROVIDER."
      );
    }

    const providers = await Promise.all(providerNames.map(createProvider));
    provider =
      providers.length === 1 ? providers[0] : new FallbackProvider(providers);

    return provider;
  })().catch((err) => {
    // Don't cache the rejection: a failed init (bad AI_PROVIDER, missing key,
    // transient import error) would otherwise be replayed to every later
    // caller, leaving AI dead until the server restarts.
    providerInit = null;
    throw err;
  });

  return providerInit;
}
