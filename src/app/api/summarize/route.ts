import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { downloadPdfFromStorage } from "@/lib/pdf/storage";
import { extractTextFromPdf } from "@/lib/pdf/extract";
import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import {
  SUMMARIZE_SYSTEM_PROMPT,
  buildSummarizeUserPrompt,
} from "@/lib/ai/prompts/summarize";
import type {
  SummarizeRequest,
  SummarizeResponse,
  SummarizeError,
} from "@/types/summarize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(message: string, status = 400): Response {
  const body: SummarizeError = { ok: false, error: message };
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function coerceArray(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof input === "string") {
    return input
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-*\d.\s]+/, "").trim())
      .filter(Boolean);
  }
  return [];
}

function parseSummaryJson(raw: string): {
  summary: string;
  keyConcepts: string[];
  examTopics: string[];
  practiceQuestions: string[];
} {
  const obj = parseJsonObjectFromModel(raw);

  return {
    summary: typeof obj.summary === "string" ? obj.summary.trim() : "",
    keyConcepts: coerceArray(obj.keyConcepts).slice(0, 10),
    examTopics: coerceArray(obj.examTopics).slice(0, 7),
    practiceQuestions: coerceArray(obj.practiceQuestions).slice(0, 5),
  };
}

export async function POST(req: NextRequest): Promise<Response> {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: { httpOnly?: boolean; maxAge?: number; path?: string; sameSite?: "lax" | "strict" | "none"; secure?: boolean } }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // no-op
          }
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return jsonError("Unauthorized", 401);
  }

  let body: SummarizeRequest;
  try {
    body = (await req.json()) as SummarizeRequest;
  } catch {
    return jsonError("Invalid JSON body");
  }

  if (!body.documentId || typeof body.documentId !== "string") {
    return jsonError("documentId is required");
  }

  // Look up the document, verify ownership, then derive storage path server-side
  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("storage_path, mime_type, owner_id")
    .eq("id", body.documentId)
    .single<{ storage_path: string; mime_type: string; owner_id: string }>();

  if (docError || !doc) {
    return jsonError("Document not found", 404);
  }

  if (doc.owner_id !== user.id) {
    return jsonError("Forbidden", 403);
  }

  if (doc.mime_type !== "application/pdf") {
    return jsonError("Only PDF documents can be summarized", 422);
  }

  let pdfBuffer: Buffer;
  try {
    pdfBuffer = await downloadPdfFromStorage(doc.storage_path);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to download PDF";
    return jsonError(msg, 404);
  }

  let extracted;
  try {
    extracted = await extractTextFromPdf(pdfBuffer);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to extract PDF text";
    return jsonError(msg, 422);
  }

  if (!extracted.text || extracted.text.length < 20) {
    return jsonError(
      "PDF appears to be empty or contains no extractable text (may be scanned/image-based).",
      422
    );
  }

  let fullRaw = "";
  try {
    const provider = getProvider();
    const userPrompt = buildSummarizeUserPrompt(extracted.text, extracted.truncated);

    for await (const delta of provider.chat(
      [{ role: "user", content: userPrompt }],
      { system: SUMMARIZE_SYSTEM_PROMPT, temperature: 0.3 }
    )) {
      fullRaw += delta;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to call AI provider";
    return jsonError(msg, 502);
  }

  let parsed;
  try {
    parsed = parseSummaryJson(fullRaw);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to parse AI response";
    return jsonError(msg, 502);
  }

  const responseBody: SummarizeResponse = {
    ok: true,
    data: {
      ...parsed,
      truncated: extracted.truncated,
      sourceChars: extracted.sourceChars,
    },
  };

  return new Response(JSON.stringify(responseBody), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
