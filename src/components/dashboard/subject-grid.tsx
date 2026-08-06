"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Plus } from "lucide-react";
import { WidgetCard } from "@/components/dashboard/widget-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { getIcon } from "@/components/dashboard/icon-map";
import { METRIC_STYLES } from "@/components/dashboard/styles";
import { cn } from "@/lib/utils";
import type { SubjectItem } from "@/lib/dashboard/types";

interface SubjectGridProps {
  subjects: SubjectItem[];
  index?: number;
}

export function SubjectGrid({ subjects, index = 0 }: SubjectGridProps) {
  return (
    <WidgetCard
      title="Your Subjects"
      subtitle={
        subjects.length > 0
          ? "Personalized to your profile"
          : "Personalized to your profile"
      }
      icon="BookOpen"
      accent="from-sky-500 to-blue-600"
      index={index}
      actionLabel="Edit profile"
      actionHref="/profile"
    >
      {subjects.length === 0 ? (
        <EmptyState
          icon="BookOpen"
          title="No subjects yet"
          description="Tell us your class, degree or exam and we'll build your subject grid automatically."
          actionLabel="Set up profile"
          actionHref="/profile"
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject, i) => {
            const style = METRIC_STYLES[subject.color];
            const Icon = getIcon(subject.icon);
            return (
              <motion.div
                key={subject.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: i * 0.04 }}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border border-border/50 bg-background/50 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:ring-4",
                  style.ring
                )}
              >
                <div
                  className={cn(
                    "pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br opacity-[0.07] blur-2xl transition-opacity duration-300 group-hover:opacity-[0.14]",
                    style.gradient
                  )}
                />
                <div className="relative">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm transition-transform duration-300 group-hover:scale-110",
                        style.gradient
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <Link
                      href="/vault"
                      aria-label={`Open ${subject.name}`}
                      className="rounded-full p-1.5 text-muted-foreground/40 opacity-0 transition-all hover:bg-muted hover:text-foreground group-hover:opacity-100"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>

                  <h3 className="mt-3 truncate text-sm font-semibold">{subject.name}</h3>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {subject.resourceCount > 0
                      ? `${subject.resourceCount} linked resource${subject.resourceCount === 1 ? "" : "s"}`
                      : "No linked resources yet"}
                  </p>

                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-muted-foreground">
                      <span>Progress</span>
                      <span className="tabular-nums">{subject.progress}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${subject.progress}%` }}
                        transition={{ duration: 0.8, delay: 0.15 + i * 0.04, ease: "easeOut" }}
                        className={cn("h-full rounded-full bg-gradient-to-r", style.bar)}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {subject.links.slice(0, 4).map((link) => {
                      const LinkIcon = getIcon(link.icon);
                      return (
                        <Link
                          key={link.label}
                          href={link.href}
                          className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/60 px-2 py-1 text-[10px] font-medium text-muted-foreground transition-all hover:border-primary/30 hover:text-primary"
                        >
                          <LinkIcon className="h-2.5 w-2.5" />
                          {link.label}
                        </Link>
                      );
                    })}
                    {subject.links.length > 4 && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-muted/60 px-2 py-1 text-[10px] font-medium text-muted-foreground">
                        <Plus className="h-2.5 w-2.5" />
                        {subject.links.length - 4} more
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </WidgetCard>
  );
}
