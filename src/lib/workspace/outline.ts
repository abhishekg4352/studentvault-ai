import "server-only";

import type { WorkspaceDocument } from "@/types/workspace";

// ============================================================================
// Document outline builder.
// Detects chapter/section headings from extracted text using lightweight
// heuristics (numbered headings, short all-cap/Title-Case lines, "Chapter N",
// "Unit N", "Lesson N", etc.). The result powers the left sidebar outline and
// lets the reader jump to sections.
// ============================================================================

export interface OutlineSection {
  id: string;
  title: string;
  level: number;          // 1 = chapter, 2 = section, 3 = subsection
  offset: number;         // character offset in extractedText
  children: OutlineSection[];
}

export interface DocumentOutline {
  sections: OutlineSection[];
  chapterCount: number;
  wordCount: number;
  estimatedReadingMinutes: number;
}

const CHAPTER_PREFIX = /^(chapter|unit|lesson|module|part|topic|section)\s+[0-9]+/i;
const NUMBERED_HEADING = /^[0-9]+[.)]\s+\S/;
const SUB_NUMBERED = /^[0-9]+[.][0-9]+(\.[0-9]+)?\s+\S/;

function isHeadingLine(line: string): { level: number } | null {
  const trimmed = line.trim();
  if (trimmed.length < 2 || trimmed.length > 90) return null;
  // Skip lines ending with sentence punctuation (likely body text).
  if (/[.!?]$/.test(trimmed) && !/^[0-9]+[.)]/.test(trimmed)) return null;

  if (CHAPTER_PREFIX.test(trimmed)) return { level: 1 };
  if (SUB_NUMBERED.test(trimmed)) return { level: 3 };
  if (NUMBERED_HEADING.test(trimmed)) return { level: 2 };

  // Short all-caps or Title-Case lines with few words.
  const words = trimmed.split(/\s+/).length;
  if (words <= 6) {
    if (trimmed === trimmed.toUpperCase() && trimmed.length > 3) return { level: 2 };
    // Title Case: most words start with a capital
    const caps = trimmed.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).length;
    if (words >= 2 && caps === words) return { level: 3 };
  }
  return null;
}

export function buildDocumentOutline(doc: WorkspaceDocument): DocumentOutline {
  const text = doc.extractedText ?? "";
  const lines = text.split("\n");

  const sections: OutlineSection[] = [];
  const stack: OutlineSection[] = [];
  let offset = 0;

  for (const rawLine of lines) {
    const heading = isHeadingLine(rawLine);
    if (heading) {
      const node: OutlineSection = {
        id: `sec-${sections.length + 1}`,
        title: rawLine.trim(),
        level: heading.level,
        offset,
        children: [],
      };

      // Maintain a stack by level to build the tree.
      while (stack.length > 0 && stack[stack.length - 1].level >= node.level) {
        stack.pop();
      }
      const parent = stack.length > 0 ? stack[stack.length - 1] : null;
      if (parent) {
        parent.children.push(node);
      } else {
        sections.push(node);
      }
      stack.push(node);
    }
    offset += rawLine.length + 1;
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const chapterCount = sections.filter((s) => s.level === 1).length || sections.length;

  return {
    sections,
    chapterCount,
    wordCount,
    estimatedReadingMinutes: Math.max(1, Math.round(wordCount / 200)),
  };
}
