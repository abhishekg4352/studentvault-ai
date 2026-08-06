"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { WidgetCard } from "@/components/dashboard/widget-card";
import { getIcon } from "@/components/dashboard/icon-map";
import { METRIC_STYLES } from "@/components/dashboard/styles";
import { cn } from "@/lib/utils";
import type { QuickAction } from "@/lib/dashboard/types";

interface QuickActionsProps {
  actions: QuickAction[];
  index?: number;
}

export function QuickActions({ actions, index = 0 }: QuickActionsProps) {
  return (
    <WidgetCard
      title="Quick Actions"
      subtitle="Jump right in"
      icon="Zap"
      accent="from-amber-500 to-orange-600"
      index={index}
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {actions.slice(0, 8).map((action, i) => {
          const style = METRIC_STYLES[action.color];
          const Icon = getIcon(action.icon);
          return (
            <motion.div
              key={action.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
            >
              <Link
                href={action.href}
                className={cn(
                  "group flex h-full flex-col gap-2.5 rounded-2xl border border-border/50 bg-background/40 p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:ring-4",
                  style.ring
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm transition-transform duration-300 group-hover:scale-110",
                    style.gradient
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold leading-tight">{action.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                    {action.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </WidgetCard>
  );
}
