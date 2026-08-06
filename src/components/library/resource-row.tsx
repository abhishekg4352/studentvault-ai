"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Bookmark, CheckCircle2, Clock, Eye } from "lucide-react";
import type { LibraryResource, ResourceType } from "@/lib/library/types";
import { RESOURCE_TYPE_META } from "@/lib/library/types";
import { getIcon } from "@/components/dashboard/icon-map";
import { cn } from "@/lib/utils";

interface ResourceRowProps {
  resource: LibraryResource;
  index?: number;
  onToggleBookmark?: (id: string, kind: "bookmark" | "favorite", active: boolean) => void;
}

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? "yesterday" : `${days}d ago`;
}

export function ResourceRow({ resource, index = 0, onToggleBookmark }: ResourceRowProps) {
  const meta = RESOURCE_TYPE_META[resource.resource_type as ResourceType] ?? RESOURCE_TYPE_META.link;
  const Icon = getIcon(meta.icon);
  const isBookmarked = resource.bookmarks.includes("bookmark");
  const isComplete = resource.is_completed || resource.bookmarks.includes("complete");
  const progress = resource.my_progress ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.4) }}
    >
      <Link
        href={`/vault/${resource.id}`}
        className="group relative flex items-center gap-4 overflow-hidden rounded-xl border border-border/60 bg-card/50 px-4 py-3 backdrop-blur-xl transition-all duration-200 hover:border-primary/30 hover:bg-card"
      >
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            meta.tint
          )}
        >
          <Icon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-semibold">{resource.title}</h3>
            {isComplete && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            {resource.subject_name && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">
                {resource.subject_name}
              </span>
            )}
            <span className={cn("rounded-full px-2 py-0.5 font-medium", meta.tint)}>
              {meta.label}
            </span>
            {resource.difficulty && <span>{resource.difficulty}</span>}
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-4 text-xs text-muted-foreground sm:flex">
          {resource.estimated_reading_minutes && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {resource.estimated_reading_minutes < 60
                ? `${resource.estimated_reading_minutes} min`
                : `${Math.round(resource.estimated_reading_minutes / 60)}h`}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3 w-3" />
            {resource.view_count}
          </span>
          <span>{timeAgo(resource.created_at)}</span>
        </div>

        {progress > 0 && (
          <div className="hidden w-20 shrink-0 sm:block">
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-violet-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1 text-right text-[10px] text-muted-foreground">
              {Math.round(progress)}%
            </p>
          </div>
        )}

        <button
          type="button"
          aria-label={isBookmarked ? "Remove bookmark" : "Bookmark"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleBookmark?.(resource.id, "bookmark", !isBookmarked);
          }}
          className={cn(
            "shrink-0 rounded-lg p-2 transition-colors",
            isBookmarked
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground opacity-0 hover:bg-muted hover:text-foreground group-hover:opacity-100"
          )}
        >
          <Bookmark className={cn("h-4 w-4", isBookmarked && "fill-current")} />
        </button>
      </Link>
    </motion.div>
  );
}
