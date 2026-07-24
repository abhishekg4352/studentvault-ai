"use client";

import { useState } from "react";
import { motion } from "framer-motion";

import type { Flashcard } from "@/types/workspace";

interface FlipCardProps {
  card: Flashcard;
}

export function FlipCard({ card }: FlipCardProps) {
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
