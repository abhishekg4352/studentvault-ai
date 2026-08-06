"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { getIcon } from "@/components/dashboard/icon-map";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface WidgetCardProps {
  title: string;
  subtitle?: string;
  icon?: string;
  accent?: string; // tailwind gradient classes for the icon chip
  actionLabel?: ReactNode;
  actionHref?: string;
  children: ReactNode;
  className?: string;
  /** Delays the staggered entrance animation. */
  index?: number;
  onAction?: () => void;
}

/**
 * The glass card shell shared by every dashboard widget. Entrance animation,
 * hover lift and the optional "view all" action stay consistent everywhere.
 */
export function WidgetCard({
  title,
  subtitle,
  icon = "Sparkles",
  accent = "from-primary to-violet-500",
  actionLabel,
  actionHref,
  children,
  className,
  index = 0,
  onAction,
}: WidgetCardProps) {
  const Icon = getIcon(icon);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.4), ease: "easeOut" }}
      className={cn("h-full")}
    >
      <div
        className={cn(
          "glass group flex h-full flex-col rounded-3xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/5 sm:p-6",
          className
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm transition-transform duration-300 group-hover:scale-110",
                accent
              )}
            >
              <Icon className="h-4.5 w-4.5" />
            </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {actionLabel ? (
          onAction ? (
            <button
              type="button"
              onClick={onAction}
              className="group/action inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              {actionLabel}
              <ArrowRight className="h-3 w-3 transition-transform group-hover/action:translate-x-0.5" />
            </button>
          ) : actionHref ? (
            <Link
              href={actionHref}
              className="group/action inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              {actionLabel}
              <ArrowRight className="h-3 w-3 transition-transform group-hover/action:translate-x-0.5" />
            </Link>
          ) : null
        ) : null}
      </div>
        {children}
      </div>
    </motion.section>
  );
}
