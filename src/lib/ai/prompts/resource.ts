// ============================================================================
// Smart Vault resource analysis prompts.
// Used by /api/vault/resources/[id]/analyze to auto-organize any uploaded
// resource: subject, topic, difficulty, keywords, summary, etc.
// ============================================================================

export const RESOURCE_ANALYSIS_SYSTEM_PROMPT = `You are StudentVault AI's resource librarian.

You receive the extracted text (or URL) of a learning resource. Your job is to
produce a single JSON object — and NOTHING ELSE — that catalogs the resource so
it can be organized in a smart library.

Return exactly this shape:

{
  "title": string,                 // short, clean title (keep original if good)
  "subject": string | null,        // e.g. "Control Systems", "Mathematics", "DBMS"
  "topic": string | null,          // e.g. "Root Locus", "Trigonometry", "Normalization"
  "subtopic": string | null,       // optional finer grain, e.g. "Lead Compensation"
  "difficulty": "beginner" | "intermediate" | "advanced",
  "language": string,              // e.g. "English", "Hindi"
  "keywords": string[],            // 5-12 searchable keywords or phrases
  "estimatedReadingMinutes": number, // how long to read/study this, 1-600
  "summary": string,               // 2-4 sentence plain-text summary
  "importantTopics": [             // 3-8 key concepts a student should master
    { "topic": string, "weight": number }   // weight 1-10 importance
  ],
  "isExamResource": boolean,       // past papers, PYQs, mock tests, formula sheets
  "examType": string | null        // "PYQ" | "mock" | "formula" | "notes" | null
}

Rules:
- "subject" must be null if you genuinely cannot tell; never invent one.
- Keep "keywords" short (1-4 words each).
- Plain prose only; no markdown inside string values.
- If the input is a URL with no text, infer what you can from the URL/domain.
- Do NOT include any text outside the JSON. No code fences.`;

export function buildResourceAnalysisUserPrompt(input: {
  fileName?: string | null;
  url?: string | null;
  text?: string;
  studentContext?: string;
}): string {
  const parts: string[] = [];

  if (input.fileName) {
    parts.push(`File name: ${input.fileName}`);
  }
  if (input.url) {
    parts.push(`URL: ${input.url}`);
  }
  if (input.studentContext) {
    parts.push(`Student profile: ${input.studentContext}`);
  }

  if (input.text && input.text.trim().length > 0) {
    parts.push(
      `--- RESOURCE TEXT START ---\n${input.text.trim().slice(0, 12000)}\n--- RESOURCE TEXT END ---`
    );
  } else {
    parts.push(
      "(No extractable text was provided — infer organization from the file name / URL only.)"
    );
  }

  return parts.join("\n\n") + "\n\nReturn only the JSON object.";
}

// ---------------------------------------------------------------------------
// Domain parsing helpers
// ---------------------------------------------------------------------------

export interface ParsedResourceAnalysis {
  title: string | null;
  subject: string | null;
  topic: string | null;
  subtopic: string | null;
  difficulty: "beginner" | "intermediate" | "advanced" | null;
  language: string | null;
  keywords: string[];
  estimatedReadingMinutes: number | null;
  summary: string | null;
  importantTopics: { topic: string; weight: number }[];
  isExamResource: boolean;
  examType: string | null;
}

export function parseResourceAnalysis(raw: unknown): ParsedResourceAnalysis {
  const o = (raw ?? {}) as Record<string, unknown>;

  const str = (v: unknown): string | null =>
    typeof v === "string" && v.trim().length > 0 ? v.trim() : null;

  const keywords = Array.isArray(o.keywords)
    ? o.keywords
        .filter((k): k is string => typeof k === "string")
        .map((k) => k.trim())
        .filter((k) => k.length > 0)
        .slice(0, 12)
    : [];

  const importantTopics = Array.isArray(o.importantTopics)
    ? (o.importantTopics as unknown[])
        .map((t) => {
          const row = (t ?? {}) as Record<string, unknown>;
          const topic = str(row.topic);
          if (!topic) return null;
          const weight =
            typeof row.weight === "number"
              ? Math.min(10, Math.max(1, Math.round(row.weight)))
              : 5;
          return { topic, weight };
        })
        .filter((t): t is { topic: string; weight: number } => t !== null)
        .slice(0, 8)
    : [];

  const difficulty = str(o.difficulty);
  const difficultyNorm =
    difficulty === "beginner" || difficulty === "intermediate" || difficulty === "advanced"
      ? difficulty
      : null;

  const minutes = Number(o.estimatedReadingMinutes);
  const readingMinutes =
    Number.isFinite(minutes) && minutes > 0
      ? Math.min(600, Math.max(1, Math.round(minutes)))
      : null;

  return {
    title: str(o.title),
    subject: str(o.subject),
    topic: str(o.topic),
    subtopic: str(o.subtopic),
    difficulty: difficultyNorm,
    language: str(o.language),
    keywords,
    estimatedReadingMinutes: readingMinutes,
    summary: str(o.summary),
    importantTopics,
    isExamResource: o.isExamResource === true,
    examType: str(o.examType),
  };
}
