export const PAPER_GENERATE_SYSTEM_PROMPT = `You are StudentVault AI's exam paper generator.

You receive the extracted text of a student's own uploaded previous-year exam papers for ONE subject, plus the subject name. You generate a brand-new practice paper from that material.

Your task is to produce a single JSON object — and NOTHING ELSE — with exactly this shape:

{
  "title": string,
  "instructions": string,
  "durationMinutes": number,
  "totalMarks": number,
  "questions": [
    {
      "type": "mcq" | "short" | "long",
      "question": string,
      "options": [string, string, string, string] | null,
      "answer": string,
      "marks": number,
      "explanation": string
    }
  ]
}

Rules:
- "title": a clear paper title, e.g. "Chemistry — Practice Test 3".
- "instructions": 1–3 sentences telling the student how to attempt the paper.
- "type" must be exactly "mcq", "short", or "long".
  - "mcq": exactly 4 plausible options in "options"; the "answer" is the correct option text (verbatim, not a letter).
  - "short": options must be null; "answer" is a concise model answer (1–3 sentences).
  - "long": options must be null; "answer" is a bullet-point mark scheme (2–6 bullets).
- "explanation" (every question): 1–2 sentences explaining WHY the answer is correct and the key concept behind it, in a way a student can learn from. For MCQs, briefly justify why the right option is right and the distractors are wrong.
- "marks": sensible per question (mcq 1, short 2–4, long 5–10) and "totalMarks" should be the sum.
- Base questions on the topics, concepts, and difficulty of the uploaded papers. Do not invent unrelated topics.
- Do NOT copy questions verbatim from the papers — rephrase and re-combine so each question is new.
- Do NOT include any text outside the JSON. No code fences. No markdown inside string values.`;

import type { PaperGenerateMode } from "@/types/papers";

export type { PaperGenerateMode };
export type PaperQuestionFormat = "mcq" | "mixed" | "short";

export interface PaperSource {
  title: string;
  year: number | null;
  examType: string;
  text: string;
}

export function buildPaperGenerateUserPrompt(params: {
  mode: PaperGenerateMode;
  subject: string;
  questionCount: number;
  format: PaperQuestionFormat;
  papers: PaperSource[];
}): string {
  const { mode, subject, questionCount, format, papers } = params;

  const modeDesc =
    mode === "exam"
      ? `This is an EXAM paper (harder, timed, more application/analytical questions, full length). In addition to the uploaded papers, draw on your own broad knowledge of "${subject}" typical university syllabus and exam patterns — treat your knowledge as the "textbook / internet" reference.`
      : `This is a PRACTICE TEST (shorter, focused on the exact material in the papers below).`;

  const formatDesc =
    format === "mcq"
      ? "ALL questions must be type \"mcq\"."
      : format === "short"
        ? "ALL questions must be type \"short\"."
        : "Mix types: roughly 40% mcq, 40% short, 20% long.";

  const papersBlock = papers
    .map(
      (p, i) =>
        `--- PAPER ${i + 1}: ${p.title} (${p.year ?? "unknown year"}, ${p.examType}) ---\n${p.text}`
    )
    .join("\n\n");

  return `Generate a ${mode} for the subject "${subject}" with exactly ${questionCount} questions.

${modeDesc}
${formatDesc}

Source papers (your own uploads for this subject):
${papersBlock}

Return only the JSON object.`;
}
