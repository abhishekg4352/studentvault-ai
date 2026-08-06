"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  Pin,
} from "lucide-react";
import type { LibraryResource, ResourceType } from "@/lib/library/types";
import { RESOURCE_TYPE_META } from "@/lib/library/types";
import { getIcon } from "@/components/dashboard/icon-map";
import { cn } from "@/lib/utils";

interface ResourceCardProps {
  resource: LibraryResource;
  index?: number;
  onToggleBookmark?: (id: string, kind: "bookmark" | "favorite", active: boolean) => void;
}

function formatReading(minutes: number | null): string | null {
  if (!minutes) return null;
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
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
  if (days === 1) return "yesterday";
  return `${days}d ago`;
}

export function ResourceCard({ resource, index = 0, onToggleBookmark }: ResourceCardProps) {
  const meta = RESOURCE_TYPE_META[resource.resource_type as ResourceType] ?? RESOURCE_TYPE_META.link;
  const Icon = getIcon(meta.icon);
  const reading = formatReading(resource.estimated_reading_minutes);
  const isBookmarked = resource.bookmarks.includes("bookmark");
  const isFavorite = resource.bookmarks.includes("favorite");
  const isPinned = resource.is_pinned || resource.bookmarks.includes("pin");
  const isComplete = resource.is_completed || resource.bookmarks.includes("complete");
  const progress = resource.my_progress ?? 0;

  const href = `/vault/${resource.id}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.5) }}
    >
      <Link
        href={href}
        className="group relative block overflow-hidden rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:bg-card hover:shadow-xl hover:shadow-primary/5"
      >
        {/* Cover / preview area */}
        <div className="relative flex h-32 items-center justify-center overflow-hidden bg-gradient-to-br from-primary/10 via-transparent to-transparent">
          {/* progress bar at top */}
          {progress > 0 && (
            <div className="absolute left-0 right-0 top-0 h-1 bg-muted">
              <div
                className="h-full bg-gradient-to-r from-primary to-violet-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
          <div
            className={cn(
              "flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110",
              meta.tint
            )}
          >
            <Icon className="h-7 w-7" />
          </div>
          {isComplete && (
            <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          )}
          {isPinned && (
            <div className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-white shadow-lg">
              <Pin className="h-3.5 w-3.5" />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="space-y-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug">
              {resource.title}
            </h3>
            <div className="flex shrink-0 items-center gap-1">
              {isFavorite && <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />}
              <button
                type="button"
                aria-label={isBookmarked ? "Remove bookmark" : "Bookmark"}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleBookmark?.(resource.id, "bookmark", !isBookmarked);
                }}
                className={cn(
                  "rounded-lg p-1.5 transition-colors",
                  isBookmarked
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground opacity-0 hover:bg-muted hover:text-foreground group-hover:opacity-100"
                )}
              >
                <Bookmark className={cn("h-4 w-4", isBookmarked && "fill-current")} />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {resource.subject_name && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                {resource.subject_name}
              </span>
            )}
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", meta.tint)}>
              {meta.label}
            </span>
            {resource.difficulty && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium",
                  resource.difficulty === "beginner"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : resource.difficulty === "advanced"
                      ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                      : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                )}
              >
                {resource.difficulty}
              </span>
            )}
          </div>

          {resource.summary && (
            <p className="line-clamp-2 text-xs text-muted-foreground">{resource.summary}</p>
          )}

          <div className="flex items-center gap-3 pt-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {resource.view_count}
            </span>
            {reading && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {reading}
              </span>
            )}
            <span className="ml-auto">{timeAgo(resource.created_at)}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
