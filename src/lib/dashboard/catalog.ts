import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { StudentProfile } from "@/lib/supabase/types";
import type { Database } from "@/lib/supabase/types";
import type { MetricColor, SubjectItem, SubjectLink } from "@/lib/dashboard/types";

// ============================================================================
// Subject catalog — the curriculum is stored in the `subject_catalog` table
// (seeded in 20260808_dashboard_engine.sql) and matched against the student
// profile. Adding a new class / branch / exam is a database insert — no code.
// ============================================================================

export interface CatalogRow {
  id: string;
  education_level: string;
  class: string | null;
  stream: string | null;
  stream_combination: string | null;
  degree: string | null;
  branch: string | null;
  competitive_exam: string | null;
  placement_domain: string | null;
  subject: string;
  icon: string;
  color: string;
  sort_order: number;
}

// All filters are optional — a profile that hasn't picked a stream, branch
// or exam yet still matches the generic rows for its education level.
type ProfileFilters = {
  class?: string | null;
  stream?: string | null;
  stream_combination?: string | null;
  degree?: string | null;
  branch?: string | null;
  competitive_exam?: string | null;
  placement_domain?: string | null;
};

/** A catalog row matches the profile when every non-null filter agrees. */
export function catalogRowMatches(
  row: Pick<CatalogRow, "class" | "stream" | "stream_combination" | "degree" | "branch" | "competitive_exam" | "placement_domain">,
  p: ProfileFilters
): boolean {
  if (row.class && row.class !== p.class) return false;
  if (row.stream && row.stream !== p.stream) return false;
  if (row.stream_combination && row.stream_combination !== p.stream_combination) return false;
  if (row.degree && row.degree !== p.degree) return false;
  if (row.branch && row.branch !== p.branch) return false;
  if (row.competitive_exam && row.competitive_exam !== p.competitive_exam) return false;
  if (row.placement_domain && row.placement_domain !== p.placement_domain) return false;
  return true;
}

/** All catalog rows applicable to a profile, sorted by their catalog order. */
export async function getCatalogSubjectsForProfile(
  supabase: SupabaseClient<Database>,
  profile: Pick<StudentProfile, "education_level"> &
    Partial<Pick<StudentProfile, "class" | "stream" | "stream_combination" | "degree" | "branch" | "competitive_exam" | "placement_domain">>
): Promise<CatalogRow[]> {
  if (!profile.education_level) return [];

  const { data, error } = await supabase
    .from("subject_catalog")
    .select("*")
    .eq("education_level", profile.education_level)
    .order("sort_order", { ascending: true });

  if (error || !data) return [];

  return data
    .filter((row) => catalogRowMatches(row, profile))
    .sort((a, b) => a.sort_order - b.sort_order);
}

/**
 * Provision a student's subjects from the catalog (idempotent). Called on
 * every dashboard load — cheap because it's a single count query — and on
 * onboarding completion so subjects exist immediately.
 */
export async function ensureUserSubjects(
  supabase: SupabaseClient<Database>,
  userId: string,
  profile: Pick<StudentProfile, "education_level"> &
    Partial<Pick<StudentProfile, "class" | "stream" | "stream_combination" | "degree" | "branch" | "competitive_exam" | "placement_domain">>
): Promise<void> {
  const { count } = await supabase
    .from("user_subjects")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (count && count > 0) return;

  const catalog = await getCatalogSubjectsForProfile(supabase, profile);
  if (catalog.length === 0) return;

  await supabase.from("user_subjects").insert(
    catalog.map((row, index) => ({
      user_id: userId,
      catalog_id: row.id,
      subject: row.subject,
      icon: row.icon,
      color: row.color,
      sort_order: row.sort_order || index,
    }))
  );
}

/**
 * Ensure a dashboard_settings row exists and follows the profile's template.
 * When the student changes education level, the template reference is updated
 * (a custom widget order is kept — the user's preference wins).
 */
export async function ensureDashboardSettings(
  supabase: SupabaseClient<Database>,
  userId: string,
  educationLevel: string | null
): Promise<void> {
  if (!educationLevel) return;

  const { data: existing } = await supabase
    .from("dashboard_settings")
    .select("id, template")
    .eq("user_id", userId)
    .maybeSingle<{ id: string; template: string | null }>();

  if (existing) {
    if (existing.template !== educationLevel) {
      await supabase
        .from("dashboard_settings")
        .update({ template: educationLevel })
        .eq("user_id", userId);
    }
    return;
  }

  await supabase
    .from("dashboard_settings")
    .insert({ user_id: userId, template: educationLevel, widget_order: [], hidden_widgets: [] });
}

// ---------------------------------------------------------------------------
// Progress computation
// ---------------------------------------------------------------------------

export interface SubjectProgressInput {
  /** All the user's live documents, grouped by the subject they belong to. */
  docStats: Map<string, { total: number; done: number }>;
  quizAccuracy: Map<string, number>; // subject → 0..1 average accuracy
}

export function computeSubjectProgress(
  subjectName: string,
  input: SubjectProgressInput
): { progress: number; resourceCount: number } {
  const stats = input.docStats.get(subjectName);
  const accuracy = input.quizAccuracy.get(subjectName);

  if (!stats && accuracy === undefined) {
    return { progress: 0, resourceCount: 0 };
  }

  const resourceCount = stats?.total ?? 0;
  let progress = 0;

  if (stats && stats.total > 0) {
    // 70% from how much of the learning pipeline is done across documents,
    // 30% from quiz accuracy — weighted toward quiz when available.
    const pipeline = stats.done / stats.total;
    progress += pipeline * 70;
  }
  if (accuracy !== undefined) {
    progress += accuracy * 30;
  }

  return { progress: Math.round(Math.min(100, Math.max(0, progress))), resourceCount };
}

/** Build the per-subject quick links rendered inside each subject card. */
export function subjectLinks(): SubjectLink[] {
  return [
    { label: "Resources", href: "/vault", icon: "FolderOpen" },
    { label: "Notes", href: "/workspace", icon: "FileText" },
    { label: "Assignments", href: "/tasks", icon: "ListChecks" },
    { label: "Flashcards", href: "/workspace", icon: "Layers" },
    { label: "Quizzes", href: "/workspace", icon: "Target" },
    { label: "PYQs", href: "/papers", icon: "Trophy" },
  ];
}

const COLORS: Record<string, MetricColor> = {
  blue: "blue",
  violet: "violet",
  emerald: "emerald",
  amber: "amber",
  rose: "rose",
  sky: "sky",
  orange: "orange",
  teal: "teal",
  fuchsia: "fuchsia",
};

export function toMetricColor(color: string | null | undefined): MetricColor {
  return (color && COLORS[color]) || "blue";
}

/** Load a student's subjects with live progress, ready for the grid. */
export async function loadUserSubjects(
  supabase: SupabaseClient<Database>,
  userId: string,
  progressInput: SubjectProgressInput
): Promise<SubjectItem[]> {
  const { data, error } = await supabase
    .from("user_subjects")
    .select("id, subject, icon, color, sort_order, pinned")
    .eq("user_id", userId)
    .order("sort_order", { ascending: true });

  if (error || !data) return [];

  return data.map((row) => {
    const { progress, resourceCount } = computeSubjectProgress(row.subject, progressInput);
    return {
      id: row.id,
      name: row.subject,
      icon: row.icon || "BookOpen",
      color: toMetricColor(row.color),
      progress,
      resourceCount,
      links: subjectLinks(),
    };
  });
}
