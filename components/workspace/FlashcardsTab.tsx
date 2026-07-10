"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Layers,
  AlertTriangle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  RotateCw,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/hooks/useWorkspace";
import type { Flashcard, FlashcardsResult } from "@/types/workspace";

function FlashcardsSkeleton() {
  return (
    <div className="mx-auto grid max-w-3xl gap-4 px-4 py-6 sm:px-6">
      {[0, 1, 2].map((i) => (
        <Card key={i}>
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-9/12" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 py-16 text-center">
      <div className="rounded-full bg-destructive/10 p-3 text-destructive">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm text-destructive">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="mr-2 h-4 w-4" />
        Retry
      </Button>
    </div>
  );
}

function FlipCard({ card }: { card: Flashcard }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div
      className="perspective-1000 h-56 w-full cursor-pointer sm:h-64"
      onClick={() => setFlipped((v) => !v)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setFlipped((v) => !v);
        }
      }}
      aria-pressed={flipped}
      aria-label={flipped ? "Show front" : "Show back"}
    >
      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 260, damping: 24 }}
      >
        <div
          className="absolute inset-0 flex flex-col justify-between rounded-xl border bg-card p-5 shadow-sm"
          style={{ backfaceVisibility: "hidden" }}
        >
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Front
          </div>
          <p className="text-center text-base font-medium leading-snug sm:text-lg">
            {card.front}
          </p>
          <div className="text-center text-xs text-muted-foreground">
            Tap to reveal
          </div>
        </div>

        <div
          className="absolute inset-0 flex flex-col justify-between rounded-xl border border-primary/30 bg-primary/5 p-5 shadow-sm"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
        >
          <div className="text-xs font-medium uppercase tracking-wide text-primary">
            Back
          </div>
          <p className="text-center text-sm leading-relaxed sm:text-base">
            {card.back}
          </p>
          <div className="text-center text-xs text-muted-foreground">
            Tap to flip back
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function FlashcardsView({ data }: { data: FlashcardsResult }) {
  const cards = useMemo(() => data.cards ?? [], [data.cards]);
  const [index, setIndex] = useState(0);

  if (cards.length === 0) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 py-16 text-center">
        <div className="rounded-full bg-muted p-3 text-muted-foreground">
          <Layers className="h-5 w-5" />
        </div>
        <p className="text-sm text-muted-foreground">
          No flashcards were generated for this document.
        </p>
      </div>
    );
  }

  const safeIndex = Math.min(index, cards.length - 1);
  const current = cards[safeIndex];

  const goPrev = () => setIndex((i) => (i - 1 + cards.length) % cards.length);
  const goNext = () => setIndex((i) => (i + 1) % cards.length);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6 sm:px-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Card{" "}
          <span className="font-medium text-foreground">
            {safeIndex + 1}
          </span>{" "}
          of {cards.length}
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIndex(0)}
          aria-label="Restart deck"
        >
          <RotateCw className="mr-1 h-4 w-4" />
          Restart
        </Button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={safeIndex}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          <FlipCard card={current} />
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          onClick={goPrev}
          disabled={cards.length <= 1}
          className="w-full sm:w-auto"
        >
          <ChevronLeft className="mr-1 h-4 w-4" />
          Previous
        </Button>
        <Button
          variant="outline"
          onClick={goNext}
          disabled={cards.length <= 1}
          className="w-full sm:w-auto"
        >
          Next
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
        {cards.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to card ${i + 1}`}
            onClick={() => setIndex(i)}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === safeIndex
                ? "w-6 bg-primary"
                : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60"
            )}
          />
        ))}
      </div>
    </div>
  );
}

export function FlashcardsTab() {
  const { runFlashcards, outputs } = useWorkspace();
  const cell = outputs.flashcards;

  useEffect(() => {
    if (cell.status === "idle") {
      void runFlashcards();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (cell.status === "loading" || cell.status === "idle") {
    return <FlashcardsSkeleton />;
  }

  if (cell.status === "error") {
    return (
      <ErrorState
        message={cell.error ?? "Failed to generate flashcards"}
        onRetry={() => {
          void runFlashcards({ regenerate: true });
        }}
      />
    );
  }

  if (cell.status === "ready" && cell.data) {
    return <FlashcardsView data={cell.data} />;
  }

  return null;
}
