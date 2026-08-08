import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { logError } from "@/lib/logger";
import {
  RESOURCE_ANALYSIS_SYSTEM_PROMPT,
  buildResourceAnalysisUserPrompt,
  parseResourceAnalysis,
} from "@/lib/ai/prompts/resource";
import {
  findOrCreateSubject,
  findOrCreateTopic,
  updateResource,
} from "@/lib/library/resources";
import { getStudentProfile } from "@/lib/profile/actions";
import { tutorContext } from "@/lib/profile/profile";
import { UPLOAD_ERROR_CODES } from "@/lib/upload/error-codes";
import type { Resource } from "@/lib/supabase/types";
import type { Json } from "@/lib/supabase/types";

// ============================================================================
// Smart Vault AI analysis — automatically organizes every resource:
// subject, topic, subtopic, difficulty, language, keywords, reading time,
// summary and important topics. Runs right after upload.
// ============================================================================

export interface AnalyzeResourceResult {
  ok: boolean;
  status?: string;
  error?: string;
}

async function loadResourceAndText(resource: Resource): Promise<{
  text: string | null;
  fileName: string | null;
}> {
  const supabase = await createClient();

  // Link resources: nothing to extract — analyze the URL itself.
  if (resource.url) {
    return { text: null, fileName: resource.title };
  }

  // File resource backed by a document.
  if (resource.document_id) {
    const { data: doc } = await supabase
      .from("documents")
      .select("storage_path, title, mime_type")
      .eq("id", resource.document_id)
      .maybeSingle<{ storage_path: string | null; title: string; mime_type: string | null }>();

    if (doc?.storage_path) {
      const mime = doc.mime_type ?? resource.mime_type;
      const isDocx =
        mime ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

      // Only text-extractable types get the full AI treatment. Legacy .doc
      // (application/msword) and .pptx are not extracted — see the comment
      // in lib/docx/extract.ts for why .doc specifically is out of scope.
      if (
        mime === "application/pdf" ||
        mime === "text/plain" ||
        mime === "text/markdown" ||
        isDocx
      ) {
        try {
          const { downloadPdfFromStorage } = await import("@/lib/pdf/storage");
          const buffer = await downloadPdfFromStorage(doc.storage_path);

          if (mime === "application/pdf") {
            const { extractTextFromPdf } = await import("@/lib/pdf/extract");
            const extracted = await extractTextFromPdf(buffer);
            if (extracted.text.length >= 20) {
              return { text: extracted.text, fileName: doc.title };
            }
          } else if (isDocx) {
            const { extractTextFromDocx } = await import("@/lib/docx/extract");
            const extracted = await extractTextFromDocx(buffer);
            if (extracted.text.length >= 20) {
              return { text: extracted.text, fileName: doc.title };
            }
          } else {
            const text = buffer.toString("utf-8");
            if (text.trim().length >= 20) {
              return { text, fileName: doc.title };
            }
          }
        } catch (err) {
          logError("Library.Analyze.Extract", err, {
            code: UPLOAD_ERROR_CODES.FILE_EXTRACTION_FAILED,
            mime,
            storagePath: doc.storage_path,
          });
        }
      }
    }
  }

  return { text: null, fileName: resource.title };
}

export async function analyzeResource(
  userId: string,
  resourceId: string
): Promise<AnalyzeResourceResult> {
  const supabase = await createClient();

  // 1. Load the resource (owner-only for now).
  const { data: resource, error: loadError } = await supabase
    .from("resources")
    .select("*")
    .eq("id", resourceId)
    .eq("owner_id", userId)
    .maybeSingle<Resource>();

  if (loadError || !resource) {
    return { ok: false, error: "Resource not found" };
  }

  // Mark analyzing (idempotent; skip if already done with metadata).
  if (resource.ai_status === "done" && resource.ai_metadata) {
    return { ok: true, status: "done" };
  }
  if (resource.ai_status === "analyzing") {
    return { ok: true, status: "analyzing" };
  }

  await supabase
    .from("resources")
    .update({ ai_status: "analyzing", ai_error: null })
    .eq("id", resourceId);

  try {
    // 2. Pull text + student profile context.
    const [{ text, fileName }, profile] = await Promise.all([
      loadResourceAndText(resource),
      getStudentProfile().catch(() => null),
    ]);

    const studentContext = tutorContext(profile) ?? undefined;

    // 3. Call the model.
    const provider = await getProvider();
    const userPrompt = buildResourceAnalysisUserPrompt({
      fileName,
      url: resource.url,
      text: text ?? undefined,
      studentContext,
    });

    let raw = "";
    for await (const delta of provider.chat(
      [{ role: "user", content: userPrompt }],
      { system: RESOURCE_ANALYSIS_SYSTEM_PROMPT, temperature: 0.2, format: "json" }
    )) {
      raw += delta;
    }

    const parsed = parseResourceAnalysis(parseJsonObjectFromModel(raw));

    // 4. Persist taxonomy + metadata.
    const educationLevel = profile?.education_level ?? null;
    const subjectId = parsed.subject
      ? await findOrCreateSubject({
          educationLevel: educationLevel ?? "general",
          name: parsed.subject,
        })
      : null;
    const topicId = subjectId && parsed.topic
      ? await findOrCreateTopic(subjectId, parsed.topic)
      : null;

    const importantTopics = parsed.importantTopics as unknown as Json;

    await updateResource(userId, resourceId, {
      title: parsed.title ?? undefined,
      subjectId,
      topicId,
      difficulty: parsed.difficulty,
      language: parsed.language,
      keywords: parsed.keywords,
      estimatedReadingMinutes: parsed.estimatedReadingMinutes,
      summary: parsed.summary,
      importantTopics,
      educationLevel: educationLevel,
      board: profile?.board ?? null,
      semester: profile?.semester ?? null,
      branch: profile?.branch ?? null,
    });

    // 5. Write tags.
    await supabase
      .from("resource_tags")
      .delete()
      .eq("resource_id", resourceId);

    const tags = new Set<string>([
      ...parsed.keywords,
      ...(parsed.examType ? [parsed.examType] : []),
    ]);
    if (tags.size > 0) {
      await supabase.from("resource_tags").insert(
        [...tags].slice(0, 12).map((tag) => ({
          resource_id: resourceId,
          tag: tag.toLowerCase(),
        }))
      );
    }

    // 6. Store full AI payload + mark done.
    const metadata: Json = {
      subject: parsed.subject,
      topic: parsed.topic,
      subtopic: parsed.subtopic,
      isExamResource: parsed.isExamResource,
      examType: parsed.examType,
      analyzedAt: new Date().toISOString(),
    };

    await supabase
      .from("resources")
      .update({ ai_status: "done", ai_metadata: metadata })
      .eq("id", resourceId);

    return { ok: true, status: "done" };
  } catch (err) {
    logError("Library.Analyze", err, {
      code: UPLOAD_ERROR_CODES.INDEXING_FAILED,
      resourceId,
    });
    const message = err instanceof Error ? err.message : "Analysis failed";
    await supabase
      .from("resources")
      .update({ ai_status: "failed", ai_error: message })
      .eq("id", resourceId);
    return { ok: false, status: "failed", error: message };
  }
}
