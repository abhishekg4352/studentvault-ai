import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { Recommendation } from "@/lib/dashboard/types";

// ============================================================================
// Recommendations — persisted, dismissible, expiring.
//
// The generator below derives recommendations from *real* database signals
// (overdue tasks, weak quiz topics, documents without progress, exam dates,
// attendance). Everything is stored in the `recommendations` table so the
// dashboard renders from the database — and the generator can later be
// upgraded to an LLM-powered one without touching a single component.
// ============================================================================

export interface RecommendationSignals {
  /** Pending academic tasks with their due dates (ISO). */
  tasks: { id: string; title: string; type: string; dueAt: string }[];
  /** Weak topics from quiz results, accuracy 0..1. */
  weakTopics: { topic: string; accuracy: number; documentTitle: string }[];
  /** Live documents with learning pipeline flags. */
  documents: {
    id: string;
    title: string;
    course: string | null;
    summaryDone: boolean;
    notesDone: boolean;
    flashcardsDone: boolean;
    questionsDone: boolean;
    revisionDone: boolean;
    hasFlashcards: boolean;
    hasQuiz: boolean;
    hasTutor: boolean;
  }[];
  /** Current study streak in days. */
  streak: number;
  /** Active days in the last 7 days (for encouragement copy). */
  activeDays: number;
  /** Latest attendance snapshot, if any. */
  attendance: { isSafe: boolean; currentPercent: number; requiredPercent: number } | null;
  /** Total hours studied. */
  hoursStudied: number;
  /** Education level label, for copy. */
  levelLabel: string;
}

interface Candidate {
  type: string;
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  icon: string;
  actionLabel: string;
  actionHref: string;
  reason: string;
  expiresHours: number;
}

const HOURS = 3600_000;
const nowIso = () => new Date().toISOString();

export function daysUntil(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

function relativeDue(iso: string): string {
  const d = daysUntil(iso);
  if (d < 0) return `${-d} day${-d === 1 ? "" : "s"} overdue`;
  if (d === 0) return "due today";
  if (d === 1) return "due tomorrow";
  return `due in ${d} days`;
}

/** Pure signal → candidate builder (unit-testable, no I/O). */
export function buildRecommendationCandidates(s: RecommendationSignals): Candidate[] {
  const candidates: Candidate[] = [];
  const now = Date.now();
  const soon = now + 3 * 86_400_000;
  const week = now + 7 * 86_400_000;

  // 1. Tasks & exams hitting their deadline -----------------------------------
  const urgentTasks = s.tasks
    .filter((t) => new Date(t.dueAt).getTime() < soon)
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
    .slice(0, 2);

  for (const task of urgentTasks) {
    const isExam = task.type === "exam";
    candidates.push({
      type: isExam ? "exam" : "task",
      title: isExam ? `Prepare for ${task.title}` : `Complete: ${task.title}`,
      description: `${relativeDue(task.dueAt)} — plan your time now so it doesn't pile up.`,
      priority: daysUntil(task.dueAt) <= 0 ? "high" : "medium",
      icon: isExam ? "Trophy" : "CalendarClock",
      actionLabel: isExam ? "Open exam prep" : "Open task",
      actionHref: "/tasks",
      reason: isExam ? "Exam approaching" : "Deadline approaching",
      expiresHours: 24,
    });
  }

  // 2. Weak topics from real quiz results --------------------------------------
  for (const topic of s.weakTopics.slice(0, 2)) {
    candidates.push({
      type: "weak_topic",
      title: `Practice: ${topic.topic}`,
      description: `Your accuracy in "${topic.documentTitle}" is ${Math.round(
        topic.accuracy * 100
      )}% — below the 70% mastery line.`,
      priority: "high",
      icon: "Target",
      actionLabel: "Start practice",
      actionHref: "/workspace",
      reason: "Weak topic detected",
      expiresHours: 24,
    });
  }

  // 3. Documents that need the next learning step ------------------------------
  for (const doc of s.documents.slice(0, 3)) {
    if (!doc.summaryDone) {
      candidates.push({
        type: "summary",
        title: `Summarize: ${doc.title}`,
        description: "Generate the AI summary to start learning this document.",
        priority: "medium",
        icon: "FileText",
        actionLabel: "Open workspace",
        actionHref: `/workspace/${doc.id}`,
        reason: "First learning step",
        expiresHours: 48,
      });
    } else if (doc.hasQuiz && !doc.questionsDone) {
      candidates.push({
        type: "quiz",
        title: `Take the quiz for ${doc.title}`,
        description: "You've done the reading — lock it in with a quiz.",
        priority: "medium",
        icon: "ListChecks",
        actionLabel: "Start quiz",
        actionHref: `/workspace/${doc.id}`,
        reason: "Ready to test yourself",
        expiresHours: 24,
      });
    } else if (doc.hasFlashcards && !doc.flashcardsDone) {
      candidates.push({
        type: "flashcards",
        title: `Review flashcards for ${doc.title}`,
        description: "Active recall beats re-reading — 10 minutes is enough.",
        priority: "low",
        icon: "Layers",
        actionLabel: "Open flashcards",
        actionHref: `/workspace/${doc.id}`,
        reason: "Spaced repetition",
        expiresHours: 48,
      });
    }
  }

  // 4. Exam prep for competitive aspirants -------------------------------------
  const examSoon = s.tasks.find((t) => t.type === "exam" && new Date(t.dueAt).getTime() > soon && new Date(t.dueAt).getTime() < week);
  if (examSoon) {
    candidates.push({
      type: "exam_prep",
      title: `${examSoon.title} is in ${daysUntil(examSoon.dueAt)} days`,
      description: "Time to shift into mock-test mode — one paper every two days keeps the pattern sharp.",
      priority: "medium",
      icon: "Trophy",
      actionLabel: "Open papers",
      actionHref: "/papers",
      reason: "Exam window",
      expiresHours: 72,
    });
  }

  // 5. Streak / consistency encouragement --------------------------------------
  if (s.streak >= 2) {
    candidates.push({
      type: "streak",
      title: `${s.streak}-day streak — keep it alive`,
      description: `You've been active ${s.activeDays} of the last 7 days. One small session today compounds the habit.`,
      priority: "low",
      icon: "Flame",
      actionLabel: "Start a session",
      actionHref: "/tools/pomodoro",
      reason: "Consistency check",
      expiresHours: 24,
    });
  } else if (s.activeDays === 0) {
    candidates.push({
      type: "kickstart",
      title: "Start your first study session",
      description: `Everything on your ${s.levelLabel} dashboard is ready — upload a PDF, start a quiz, or set a 25-minute focus block.`,
      priority: "medium",
      icon: "Rocket",
      actionLabel: "Set up a focus block",
      actionHref: "/tools/pomodoro",
      reason: "Getting started",
      expiresHours: 72,
    });
  } else if (s.hoursStudied === 0) {
    candidates.push({
      type: "focus",
      title: "Track your study time",
      description: "Complete a focus session with the pomodoro timer and it counts toward your study hours here.",
      priority: "low",
      icon: "Timer",
      actionLabel: "Open timer",
      actionHref: "/tools/pomodoro",
      reason: "Study time",
      expiresHours: 72,
    });
  }

  // 6. Attendance at risk --------------------------------------------------------
  if (s.attendance && !s.attendance.isSafe) {
    candidates.push({
      type: "attendance",
      title: "Attendance needs attention",
      description: `You're at ${s.attendance.currentPercent.toFixed(
        1
      )}% — attend ${Math.max(0, Math.ceil(s.attendance.requiredPercent - s.attendance.currentPercent))} more classes to reach ${s.attendance.requiredPercent}%.`,
      priority: "high",
      icon: "CalendarCheck",
      actionLabel: "Check attendance",
      actionHref: "/tools/attendance",
      reason: "Below required %",
      expiresHours: 48,
    });
  }

  return candidates.slice(0, 6);
}

function toRow(c: Candidate) {
  return {
    type: c.type,
    title: c.title,
    description: c.description,
    priority: c.priority,
    icon: c.icon,
    action_label: c.actionLabel,
    action_href: c.actionHref,
    reason: c.reason,
  };
}

/**
 * Load the active (non-dismissed, non-expired) recommendations. When none
 * exist, generate a fresh set from the signals, persist it, and return it.
 */
export async function loadOrGenerateRecommendations(
  supabase: SupabaseClient<Database>,
  userId: string,
  signals: RecommendationSignals
): Promise<Recommendation[]> {
  const { data: active } = await supabase
    .from("recommendations")
    .select("*")
    .eq("user_id", userId)
    .eq("dismissed", false)
    .or(`expires_at.is.null,expires_at.gt.${nowIso()}`)
    .order("created_at", { ascending: false })
    .limit(8);

  if (active && active.length > 0) {
    return active.slice(0, 6).map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      description: r.description ?? "",
      priority: (r.priority as Recommendation["priority"]) ?? "medium",
      icon: r.icon || "Sparkles",
      actionLabel: r.action_label ?? "Open",
      actionHref: r.action_href ?? "/dashboard",
      reason: r.reason ?? "",
    }));
  }

  // No active suggestions — generate a fresh batch.
  const candidates = buildRecommendationCandidates(signals);

  if (candidates.length === 0) return [];

  // Clean up stale rows so dismissed suggestions stay dismissed until the
  // next full refresh.
  await supabase
    .from("recommendations")
    .delete()
    .eq("user_id", userId)
    .eq("dismissed", true)
    .lte("expires_at", new Date(Date.now() - 7 * 24 * HOURS).toISOString());

  const inserted = await supabase
    .from("recommendations")
    .insert(
      candidates.map((c) => ({
        user_id: userId,
        ...toRow(c),
        expires_at: new Date(Date.now() + c.expiresHours * HOURS).toISOString(),
      }))
    )
    .select("*");

  return (inserted.data ?? []).map((r) => ({
    id: r.id,
    type: r.type,
    title: r.title,
    description: r.description ?? "",
    priority: (r.priority as Recommendation["priority"]) ?? "medium",
    icon: r.icon || "Sparkles",
    actionLabel: r.action_label ?? "Open",
    actionHref: r.action_href ?? "/dashboard",
    reason: r.reason ?? "",
  }));
}
