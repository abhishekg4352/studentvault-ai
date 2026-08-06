"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bookmark,
  Check,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { saveGeneratedPaper } from "@/app/(app)/papers/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { GeneratedPaper, PaperGenerateMode } from "@/types/papers";
import { PaperResult } from "./paper-result";

interface GeneratePanelProps {
  subject: string;
  paperCount: number;
  mode: PaperGenerateMode;
  onClose: () => void;
}

const LOADING_STEPS = [
  "Reading your papers…",
  "Spotting the key topics…",
  "Designing questions…",
  "Writing answers…",
  "Finalizing the paper…",
];

const QUESTION_COUNTS = [5, 10, 15, 20, 30];

export function GeneratePanel({
  subject,
  paperCount,
  mode,
  onClose,
}: GeneratePanelProps) {
  const router = useRouter();
  const [questionCount, setQuestionCount] = useState(mode === "exam" ? 20 : 10);
  const [format, setFormat] = useState<"mcq" | "mixed" | "short">("mixed");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedPaper | null>(null);
  const [sourcesUsed, setSourcesUsed] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setResult(null);
    setSaved(false);
    setSaveError(null);

    const stepTimer = window.setInterval(() => {
      setLoadingStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1));
    }, 4000);

    try {
      const res = await fetch("/api/papers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, mode, questionCount, format }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: { paper: GeneratedPaper; sourcesUsed: string[] };
      };
      if (!json.ok || !json.data) {
        setError(json.error ?? "Generation failed. Please try again.");
        return;
      }
      setResult(json.data.paper);
      setSourcesUsed(json.data.sourcesUsed ?? []);
    } catch {
      setError("Could not reach the generator. Is the dev server running?");
    } finally {
      window.clearInterval(stepTimer);
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!result) return;
    setSaving(true);
    setSaveError(null);
    const res = await saveGeneratedPaper({ subject, mode, paper: result });
    setSaving(false);
    if (res?.error) {
      setSaveError(res.error);
      return;
    }
    setSaved(true);
    // Re-fetch the server page so the Saved papers section updates below.
    router.refresh();
  }

  return (
    <div className="rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/5 to-transparent p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">
            {mode === "exam" ? "Generate Exam" : "Generate Practice Test"}
          </h3>
          <Badge variant="secondary" className="ml-1">
            {subject}
          </Badge>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
          <X className="h-4 w-4" />
        </Button>
      </div>

      {!result && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              Questions
            </p>
            <Select
              value={String(questionCount)}
              onValueChange={(v) => setQuestionCount(Number(v))}
            >
              <SelectTrigger className="h-9 w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {QUESTION_COUNTS.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Format</p>
            <Select
              value={format}
              onValueChange={(v) => setFormat(v as typeof format)}
            >
              <SelectTrigger className="h-9 w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mixed">Mixed</SelectItem>
                <SelectItem value="mcq">Multiple choice</SelectItem>
                <SelectItem value="short">Short answer</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={handleGenerate}
            disabled={loading || paperCount === 0}
            className="h-9"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {mode === "exam" ? "Generate Exam" : "Generate Test"}
              </>
            )}
          </Button>
          {paperCount === 0 && (
            <p className="text-xs text-muted-foreground">
              Upload a paper first — the AI writes from your material.
            </p>
          )}
        </div>
      )}

      {loading && (
        <motion.p
          key={loadingStep}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          {LOADING_STEPS[loadingStep]}
        </motion.p>
      )}

      {error && (
        <div className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      <AnimatePresence>
        {result && (
          <div className="mt-5">
            <PaperResult
              paper={result}
              sourcesUsed={sourcesUsed}
              footer={
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerate}
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Regenerate
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setResult(null)}
                  >
                    Change settings
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={saving || saved}
                    className="ml-auto"
                  >
                    {saved ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Saved
                      </>
                    ) : saving ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" /> Save
                      </>
                    )}
                  </Button>
                </>
              }
            />
            {saveError && (
              <p className="mt-3 text-xs text-destructive">{saveError}</p>
            )}
            {saved && (
              <p className="mt-3 text-xs text-muted-foreground">
                Saved to your library — reopen it any time from this folder.
              </p>
            )}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
