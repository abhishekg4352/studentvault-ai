"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ClipboardCopy, Eye, EyeOff, FileText, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { printPaper } from "@/lib/papers/print";
import type { GeneratedPaper } from "@/types/papers";

interface PaperResultProps {
  paper: GeneratedPaper;
  sourcesUsed?: string[];
  /** Extra actions rendered at the end (e.g. Save). */
  footer?: React.ReactNode;
}

export function PaperResult({
  paper,
  sourcesUsed = [],
  footer,
}: PaperResultProps) {
  const [showAnswers, setShowAnswers] = useState(false);
  const [copied, setCopied] = useState(false);

  function paperToText(): string {
    const lines = [
      paper.title,
      `Duration: ${paper.durationMinutes} min  |  Total marks: ${paper.totalMarks}`,
      "",
      `Instructions: ${paper.instructions}`,
      "",
      ...paper.questions.flatMap((q, i) => {
        const out = [
          `Q${i + 1} (${q.marks} marks) [${q.type.toUpperCase()}] — ${q.question}`,
        ];
        if (q.options?.length) {
          q.options.forEach((o, j) =>
            out.push(`  ${String.fromCharCode(97 + j)}) ${o}`)
          );
        }
        if (showAnswers) {
          out.push(`  ANSWER: ${q.answer}`);
          if (q.explanation) out.push(`  WHY: ${q.explanation}`);
        }
        out.push("");
        return out;
      }),
    ];
    return lines.join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(paperToText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — ignore.
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <FileText className="h-4 w-4 text-primary" />
        <span className="font-semibold">{paper.title}</span>
        <Badge variant="secondary">{paper.durationMinutes} min</Badge>
        <Badge variant="secondary">{paper.totalMarks} marks</Badge>
        <Badge variant="secondary">{paper.questions.length} questions</Badge>
        <div className="ml-auto flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowAnswers((s) => !s)}
          >
            {showAnswers ? (
              <>
                <EyeOff className="h-3.5 w-3.5" /> Hide answers
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> Show answers
              </>
            )}
          </Button>
          <Button size="sm" variant="outline" onClick={handleCopy}>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <ClipboardCopy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => printPaper(paper, showAnswers)}
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">{paper.instructions}</p>

      {sourcesUsed.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Based on: {sourcesUsed.join(" · ")}
        </p>
      )}

      <ol className="space-y-3">
        {paper.questions.map((q, i) => (
          <li
            key={i}
            className="rounded-xl border border-border/50 bg-background/40 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium">
                <span className="mr-2 text-primary">Q{i + 1}.</span>
                {q.question}
              </p>
              <Badge variant="secondary" className="shrink-0">
                {q.marks} mark{q.marks === 1 ? "" : "s"}
              </Badge>
            </div>

            {q.options && q.options.length > 0 && (
              <ul className="mt-2 space-y-1">
                {q.options.map((opt, j) => (
                  <li
                    key={j}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-2 py-1 text-sm",
                      showAnswers &&
                        opt === q.answer &&
                        "bg-emerald-500/10 font-medium text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    <span className="text-muted-foreground">
                      {String.fromCharCode(97 + j)})
                    </span>
                    {opt}
                    {showAnswers && opt === q.answer && (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    )}
                  </li>
                ))}
              </ul>
            )}

            <AnimatePresence>
              {showAnswers && q.answer && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-2 overflow-hidden"
                >
                  <div className="space-y-1.5 rounded-lg bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                    <p className="whitespace-pre-line">
                      <span className="font-semibold text-foreground">
                        Answer:
                      </span>{" "}
                      {q.answer}
                    </p>
                    {q.explanation && (
                      <p className="text-xs leading-relaxed">
                        <span className="font-semibold text-foreground">
                          Why:
                        </span>{" "}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        ))}
      </ol>

      <p className="text-[11px] text-muted-foreground">
        Tip: toggle <span className="font-medium">Show answers</span> before
        printing to include the answer key, then choose “Save as PDF” in the
        print dialog.
      </p>

      {footer && <div className="flex gap-2">{footer}</div>}
    </motion.div>
  );
}
