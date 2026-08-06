"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  BookOpen,
  Brain,
  Briefcase,
  Calculator,
  CalendarCheck,
  CalendarClock,
  Code2,
  Database,
  FileCheck,
  FileText,
  FlaskConical,
  FolderOpen,
  Layers,
  ListChecks,
  Sigma,
  Target,
  Timer,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ProfileSection, ProfileSectionGrid } from "@/lib/profile/dashboard";

const ICONS: Record<string, LucideIcon> = {
  BookOpen,
  ListChecks,
  CalendarClock,
  FolderOpen,
  FileText,
  Trophy,
  Layers,
  Brain,
  Timer,
  CalendarCheck,
  Calculator,
  FlaskConical,
  Sigma,
  Target,
  Code2,
  Database,
  Users,
  FileCheck,
  Briefcase,
};

const ACCENTS: Record<ProfileSection["accent"], { gradient: string; ring: string }> = {
  blue: { gradient: "from-sky-500 to-blue-600", ring: "group-hover:ring-sky-500/30" },
  violet: { gradient: "from-violet-500 to-purple-600", ring: "group-hover:ring-violet-500/30" },
  emerald: { gradient: "from-emerald-500 to-teal-600", ring: "group-hover:ring-emerald-500/30" },
  amber: { gradient: "from-amber-500 to-orange-600", ring: "group-hover:ring-amber-500/30" },
  rose: { gradient: "from-rose-500 to-pink-600", ring: "group-hover:ring-rose-500/30" },
};

export function ProfileSections({ sections }: { sections: ProfileSectionGrid }) {
  return (
    <div className="grid gap-6">
      {sections.map((section, sIdx) => {
        const accent = ACCENTS[section.accent];
        return (
          <motion.section
            key={section.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: sIdx * 0.07, ease: "easeOut" }}
          >
            <Card className="overflow-hidden border-border/60 shadow-sm">
              <CardHeader className="border-b border-border/50 pb-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <span
                    className={cn(
                      "inline-block h-1.5 w-1.5 rounded-full bg-gradient-to-r",
                      accent.gradient
                    )}
                  />
                  {section.title}
                </CardTitle>
                <CardDescription>{section.subtitle}</CardDescription>
              </CardHeader>

              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {section.links.map((link) => {
                  const Icon = ICONS[link.icon] ?? FolderOpen;
                  return (
                    <Link key={`${section.id}-${link.label}`} href={link.href}>
                      <div
                        className={cn(
                          "group flex h-full items-start gap-3 rounded-2xl border border-border/60 bg-background p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-transparent hover:shadow-lg hover:ring-4",
                          accent.ring
                        )}
                      >
                        <div
                          className={cn(
                            "rounded-xl bg-gradient-to-br p-2.5 text-white shadow-sm transition-transform duration-200 group-hover:scale-110",
                            accent.gradient
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{link.label}</p>
                          {link.subtitle && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                              {link.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </motion.section>
        );
      })}
    </div>
  );
}
