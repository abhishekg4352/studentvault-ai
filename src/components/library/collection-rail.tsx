"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { SmartCollection } from "@/lib/library/types";
import { ResourceCard } from "@/components/library/resource-card";
import { getIcon } from "@/components/dashboard/icon-map";
import { cn } from "@/lib/utils";

interface CollectionRailProps {
  collection: SmartCollection;
  onToggleBookmark?: (id: string, kind: "bookmark" | "favorite", active: boolean) => void;
}

export function CollectionRail({ collection, onToggleBookmark }: CollectionRailProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const Icon = getIcon(collection.icon);

  const scrollBy = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 260, behavior: "smooth" });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-4 px-1">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg",
              collection.accent
            )}
          >
            <Icon className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{collection.title}</h2>
            <p className="text-xs text-muted-foreground">{collection.subtitle}</p>
          </div>
        </div>
        <div className="hidden items-center gap-1 sm:flex">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="rounded-xl border border-border/60 p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Scroll left"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="rounded-xl border border-border/60 p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Scroll right"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="scrollbar-hide -mx-1 flex gap-4 overflow-x-auto px-1 pb-2 pt-1"
      >
        {collection.resources.map((r, i) => (
          <div key={r.id} className="w-56 shrink-0 sm:w-60">
            <ResourceCard resource={r} index={i} onToggleBookmark={onToggleBookmark} />
          </div>
        ))}
      </div>
    </section>
  );
}
