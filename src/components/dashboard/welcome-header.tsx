"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { GraduationCap, Pencil, Rocket, Sparkles } from "lucide-react";

interface WelcomeHeaderProps {
  userName: string;
  profileSummary: string;
  profileHref: string;
  goal: string | null;
  hasData: boolean;
  educationLevel: string | null;
}

function greetingFor(hour: number): { text: string; emoji: string } {
  if (hour >= 5 && hour < 12) return { text: "Good Morning", emoji: "🌅" };
  if (hour >= 12 && hour < 17) return { text: "Good Afternoon", emoji: "☀️" };
  if (hour >= 17 && hour < 21) return { text: "Good Evening", emoji: "🌆" };
  return { text: "Good Night", emoji: "🌙" };
}

function currentDate(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function WelcomeHeader({
  userName,
  profileSummary,
  profileHref,
  goal,
  hasData,
  educationLevel,
}: WelcomeHeaderProps) {
  const [greeting, setGreeting] = useState<{ text: string; emoji: string }>(() =>
    greetingFor(new Date().getHours())
  );
  const [date, setDate] = useState<string>(() => currentDate());

  useEffect(() => {
    setGreeting(greetingFor(new Date().getHours()));
    setDate(currentDate());
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative overflow-hidden rounded-3xl border border-primary/10 bg-gradient-to-br from-primary/10 via-background/40 to-violet-500/10 p-6 backdrop-blur-xl sm:p-8"
    >
      {/* ambient glow */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            {date}
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {greeting.text} {userName}{" "}
            <span className="inline-block animate-wave">{greeting.emoji}</span>
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={profileHref}
              className="group inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 py-1.5 pl-3 pr-4 text-sm font-medium text-primary transition-all duration-200 hover:bg-primary/10 hover:shadow-md hover:shadow-primary/10"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                <GraduationCap className="h-3.5 w-3.5" />
              </span>
              {profileSummary || "Set up your profile"}
              <Pencil className="h-3.5 w-3.5 opacity-50 transition-opacity group-hover:opacity-100" />
            </Link>

            {goal && (
              <span className="inline-flex max-w-md items-center gap-2 rounded-full border border-border/60 bg-background/50 px-4 py-1.5 text-sm text-muted-foreground">
                <Rocket className="h-3.5 w-3.5 text-violet-500" />
                <span className="truncate">{goal}</span>
              </span>
            )}
          </div>
        </div>

        {hasData ? (
          <p className="shrink-0 text-sm text-muted-foreground">
            Here&apos;s your focus for today —{" "}
            <span className="font-medium text-foreground">one step at a time.</span>
          </p>
        ) : (
          <p className="shrink-0 text-sm text-muted-foreground">
            {educationLevel
              ? "Your personalized dashboard is ready — let's fill it with progress."
              : "Complete your profile to unlock your personalized dashboard."}
          </p>
        )}
      </div>
    </motion.div>
  );
}
