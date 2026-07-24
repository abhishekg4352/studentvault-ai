"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layers, ChevronLeft, ChevronRight, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FlipCard } from "@/components/workspace/FlipCard";
import type { FlashcardsResult } from "@/types/workspace";

interface FlashcardsViewProps {
  data: FlashcardsResult;
}

export function FlashcardsView({ data }: FlashcardsViewProps) {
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
