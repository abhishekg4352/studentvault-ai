import { NextResponse } from "next/server";
import { getProvider } from "@/lib/ai/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const provider = await getProvider();
    const id = provider.id;
    let modelLabel: string;

    if (id === "openai") {
      modelLabel = `OpenAI-compatible - ${process.env.OPENAI_MODEL || "gpt-4o-mini"}`;
    } else if (id === "groq") {
      modelLabel = `Groq - ${process.env.GROQ_MODEL || "llama-3.3-70b-versatile"}`;
    } else if (id === "ollama") {
      modelLabel = `Ollama - ${process.env.OLLAMA_MODEL || "llama3.1:8b"}`;
    } else {
      modelLabel = `${id} - unknown`;
    }

    return NextResponse.json({ label: modelLabel });
  } catch {
    return NextResponse.json({ label: null });
  }
}
