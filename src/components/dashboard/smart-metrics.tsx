"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { animate, motion } from "framer-motion";
import { getIcon } from "@/components/dashboard/icon-map";
import { METRIC_STYLES } from "@/components/dashboard/styles";
import { cn } from "@/lib/utils";
import type { SmartCard } from "@/lib/dashboard/types";

interface SmartMetricsProps {
  cards: SmartCard[];
}

/** Animate a number from 0 → target once the card is visible. */
function CountUp({ value, display }: { value: number; display: string }) {
  const [shown, setShown] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);
  const controlsRef = useRef<ReturnType<typeof animate> | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          controlsRef.current = animate(0, value, {
            duration: 0.9,
            ease: "easeOut",
            onUpdate: (v) => setShown(Math.round(v)),
          });
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      controlsRef.current?.stop();
    };
  }, [value]);

  // Show the animated integer until it lands, then the pre-formatted display
  // (handles non-integer values like a GPA of 8.75 gracefully).
  const done = shown === Math.round(value);
  return <span ref={ref}>{done ? display : shown}</span>;
}

export function SmartMetrics({ cards }: SmartMetricsProps) {
  if (cards.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
      {cards.map((card, index) => {
        const style = METRIC_STYLES[card.color];
        const Icon = getIcon(card.icon);
        const inner = (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.05, ease: "easeOut" }}
            className={cn(
              "glass group relative flex h-full flex-col gap-3 overflow-hidden rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
              style.glow,
              "hover:ring-4",
              style.ring
            )}
          >
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm transition-transform duration-300 group-hover:scale-110",
                  style.gradient
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {card.unit ?? ""}
              </span>
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums tracking-tight">
                <CountUp value={card.value} display={card.display} />
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-foreground/80">
                {card.label}
              </p>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                {card.hint}
              </p>
            </div>
          </motion.div>
        );

        return card.href ? (
          <Link key={card.id} href={card.href} className="block h-full">
            {inner}
          </Link>
        ) : (
          <div key={card.id} className="block h-full">
            {inner}
          </div>
        );
      })}
    </div>
  );
}
