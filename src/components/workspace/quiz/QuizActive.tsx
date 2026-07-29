"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronRight, Timer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { QUIZ_DEFAULTS } from "@/lib/quiz/constants";
import { createCountdown, formatTimeRemaining } from "@/lib/quiz/timer";
import type { QuizQuestion } from "@/lib/quiz/types";
import { useQuizContext } from "./QuizProvider";
import { QuizCard } from "./QuizCard";

function isAnsweredFor(
  answers: { questionId: string; value: string }[],
  questionId: string
): boolean {
  return answers.some((a) => a.questionId === questionId && a.value.length > 0);
}

interface QuizOptionProps {
  label: string;
  selected: boolean;
  onSelect: () => void;
  disabled: boolean;
}

function QuizOption({ label, selected, onSelect, disabled }: QuizOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all",
        "hover:border-primary/40 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60",
        selected
          ? "border-primary bg-primary/10"
          : "border-border/50 bg-background/60"
      )}
    >
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
          selected
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border/60 text-muted-foreground"
        )}
      >
        {selected ? <Check className="h-3 w-3" /> : label[0]}
      </span>
      <span className="flex-1">{label}</span>
    </button>
  );
}

export function QuizActive() {
  const {
    payload,
    status,
    currentIndex,
    answers,
    submitAnswer,
    next,
  } = useQuizContext();

  const question: QuizQuestion | undefined = payload?.questions[currentIndex];
  const total = payload?.questions.length ?? 0;
  const [value, setValue] = useState("");
  const [secondsLeft, setSecondsLeft] = useState<number>(QUIZ_DEFAULTS.timerSeconds);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (status !== "active" || !question) return;
    setValue("");
    setSecondsLeft(QUIZ_DEFAULTS.timerSeconds);
    startedAtRef.current = Date.now();
    const countdown = createCountdown(QUIZ_DEFAULTS.timerSeconds, () => {
      submitAnswer(value, true, QUIZ_DEFAULTS.timerSeconds * 1000);
      next();
    });
    const tick = setInterval(() => setSecondsLeft(countdown.getRemaining()), 250);
    return () => {
      countdown.cancel();
      clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, status, question?.id]);

  const answered = useMemo(
    () => (question ? isAnsweredFor(answers, question.id) : false),
    [answers, question]
  );

  if (!question) return null;

  const progressPct = ((currentIndex + 1) / Math.max(total, 1)) * 100;

  return (
    <QuizCard>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <Badge variant="outline">
            Question {currentIndex + 1} of {total}
          </Badge>
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium",
              secondsLeft <= 5
                ? "border-rose-500/40 bg-rose-500/10 text-rose-700"
                : "border-border/50 bg-muted/40 text-foreground"
            )}
            aria-live="polite"
          >
            <Timer className="h-3.5 w-3.5" />
            {formatTimeRemaining(secondsLeft)}
          </div>
        </div>

        <Progress value={progressPct} />

        <AnimatePresence mode="wait">
          <motion.div
            key={question.id}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col gap-4"
          >
            <h3 className="text-base font-medium leading-relaxed sm:text-lg">
              {question.prompt}
            </h3>

            {question.type === "mcq" && (
              <div className="flex flex-col gap-2">
                {question.options.map((opt) => (
                  <QuizOption
                    key={opt}
                    label={opt}
                    selected={value === opt}
                    onSelect={() => {
                      setValue(opt);
                      submitAnswer(opt, false, Date.now() - startedAtRef.current);
                    }}
                    disabled={false}
                  />
                ))}
              </div>
            )}

            {question.type === "true_false" && (
              <div className="grid grid-cols-2 gap-2">
                {(["true", "false"] as const).map((opt) => (
                  <QuizOption
                    key={opt}
                    label={opt === "true" ? "True" : "False"}
                    selected={value === opt}
                    onSelect={() => {
                      setValue(opt);
                      submitAnswer(opt, false, Date.now() - startedAtRef.current);
                    }}
                    disabled={false}
                  />
                ))}
              </div>
            )}

            {question.type === "fill_blank" && (
              <input
                type="text"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  submitAnswer(
                    e.target.value,
                    false,
                    Date.now() - startedAtRef.current
                  );
                }}
                placeholder="Type your answer…"
                className="rounded-xl border border-border/50 bg-background/60 px-4 py-3 text-sm focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex justify-end">
          <Button onClick={next} disabled={!answered}>
            {currentIndex === total - 1 ? "See Results" : "Next"}
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </QuizCard>
  );
}
