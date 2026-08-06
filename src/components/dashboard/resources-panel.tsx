"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { FileText, FolderOpen, Star, Trophy } from "lucide-react";
import { WidgetCard } from "@/components/dashboard/widget-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { cn } from "@/lib/utils";
import type { ResourceItem } from "@/lib/dashboard/types";

interface ResourcesPanelProps {
  items: ResourceItem[];
  index?: number;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  return `${days}d ago`;
}

const KIND_META: Record<ResourceItem["kind"], { icon: typeof FileText; label: string; tint: string }> = {
  document: { icon: FileText, label: "Document", tint: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  paper: { icon: Trophy, label: "Paper", tint: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  generated: { icon: FolderOpen, label: "Generated", tint: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
};

export function ResourcesPanel({ items, index = 0 }: ResourcesPanelProps) {
  return (
    <WidgetCard
      title="Recent Resources"
      subtitle="From your vault"
      icon="FolderOpen"
      accent="from-emerald-500 to-teal-600"
      index={index}
      actionLabel="Open vault"
      actionHref="/vault"
    >
      {items.length === 0 ? (
        <EmptyState
          icon="Upload"
          title="Your vault is empty"
          description="Upload your first PDF — notes, textbooks or past papers — and it'll appear here."
          actionLabel="Upload a PDF"
          actionHref="/vault"
        />
      ) : (
        <ul className="space-y-2">
          {items.slice(0, 5).map((item, i) => {
            const meta = KIND_META[item.kind];
            const Icon = meta.icon;
            return (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
              >
                <Link
                  href={item.href}
                  className="group flex items-center gap-3 rounded-xl border border-transparent px-2 py-2 transition-all duration-200 hover:border-border/60 hover:bg-background/60"
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      meta.tint
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.subtitle} · {timeAgo(item.updatedAt)}
                    </p>
                  </div>
                  {item.starred && (
                    <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                  )}
                </Link>
              </motion.li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
