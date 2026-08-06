"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getIcon } from "@/components/dashboard/icon-map";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  className?: string;
}

/** Beautiful, consistent empty state used across every dashboard widget. */
export function EmptyState({
  icon = "Sparkles",
  title,
  description,
  actionLabel,
  actionHref,
  className,
}: EmptyStateProps) {
  const Icon = getIcon(icon);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border/70 bg-gradient-to-b from-background/60 to-transparent px-6 py-10 text-center",
        className
      )}
    >
      <div className="relative">
        <div className="absolute inset-0 -z-10 rounded-full bg-gradient-to-br from-primary/20 to-violet-500/20 blur-2xl" />
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 to-violet-500/10 shadow-inner">
          <Icon className="h-6 w-6 text-primary" />
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {actionLabel && actionHref && (
        <Button asChild size="sm" className="mt-1 rounded-full px-4">
          <Link href={actionHref}>
            {actionLabel}
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    </motion.div>
  );
}
