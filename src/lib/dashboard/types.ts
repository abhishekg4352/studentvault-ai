// ============================================================================
// Dashboard definition — the serializable contract between the server engine
// (src/lib/dashboard/engine.ts) and the client renderer
// (src/components/dashboard/definition-view.tsx).
//
// Everything the dashboard renders is described here. Nothing is hardcoded in
// the page: the widget order/spans come from the DB template, and every card's
// data is computed from the student profile + database.
// ============================================================================

import type { ProfileSectionGrid } from "@/lib/profile/dashboard";

export type WidgetSpan = "full" | "half" | "third" | "two-thirds";

export type WidgetId =
  | "welcome"
  | "smart-metrics"
  | "today-focus"
  | "recommendations"
  | "subjects"
  | "resources"
  | "activity"
  | "quick-actions"
  | "weekly-progress"
  | "learning-score"
  | "attendance"
  | "profile-links";

/** One entry of a dashboard template's `widgets` JSONB. */
export interface WidgetSlot {
  id: WidgetId;
  span: WidgetSpan;
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

export type MetricColor =
  | "blue"
  | "violet"
  | "emerald"
  | "amber"
  | "rose"
  | "sky"
  | "orange"
  | "teal"
  | "fuchsia";

export interface SmartCard {
  id: string;
  label: string;
  display: string; // pre-formatted value, e.g. "4 days", "12.5 hrs"
  value: number; // raw numeric value (for count-up / rings)
  unit?: string;
  icon: string; // lucide icon name
  color: MetricColor;
  hint: string; // small caption under the value
  href?: string;
  trend?: number; // optional % change vs previous week
}

export interface FocusItem {
  id: string;
  kind: "task" | "exam" | "weak_topic" | "quiz" | "document" | "streak";
  title: string;
  description: string;
  urgency: "high" | "medium" | "low";
  href?: string;
  timeLabel?: string;
}

export interface Recommendation {
  id: string;
  type: string;
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  icon: string;
  actionLabel: string;
  actionHref: string;
  reason: string;
}

export interface SubjectItem {
  id: string;
  name: string;
  icon: string;
  color: MetricColor;
  progress: number; // 0..100
  resourceCount: number;
  links: SubjectLink[];
}

export interface SubjectLink {
  label: string;
  href: string;
  icon: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  kind: "document" | "paper" | "generated";
  subtitle: string;
  updatedAt: string; // ISO
  href: string;
  starred: boolean;
}

export interface ActivityItem {
  id: string;
  kind:
    | "upload"
    | "chat"
    | "quiz"
    | "flashcards"
    | "summary"
    | "notes"
    | "task_done"
    | "focus";
  title: string;
  detail: string;
  at: string; // ISO timestamp
  href?: string;
}

export interface QuickAction {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: string;
  color: MetricColor;
}

export interface WeeklyDay {
  day: string; // short label e.g. "Mon"
  date: string; // ISO date
  value: number; // 0..100 intensity
  minutes: number;
}

export interface AttendanceSnapshot {
  currentPercent: number;
  requiredPercent: number;
  canMiss: number;
  needToAttend: number;
  isSafe: boolean;
}

export interface GpaSnapshot {
  gpa: number;
  label: string;
  scale: string;
  credits: number;
}

// ---------------------------------------------------------------------------
// Sections bag — one entry per widget id (subset rendered per template)
// ---------------------------------------------------------------------------

export interface DashboardSections {
  welcome: {
    profileSummary: string;
    profileHref: string;
    goal: string | null;
  };
  smartCards: SmartCard[];
  focus: FocusItem[];
  recommendations: Recommendation[];
  subjects: SubjectItem[];
  resources: ResourceItem[];
  activity: ActivityItem[];
  quickActions: QuickAction[];
  weekly: WeeklyDay[];
  learningScore: { score: number; label: string; caption: string };
  attendance: AttendanceSnapshot | null;
  gpa: GpaSnapshot | null;
  /** Profile-driven quick links (from lib/profile/dashboard). */
  profileLinks: ProfileSectionGrid;
}

export interface DashboardDefinition {
  userName: string;
  educationLevel: string | null;
  /** Ordered widget slots — resolved from the DB template + user settings. */
  widgets: WidgetSlot[];
  sections: DashboardSections;
  /** True when the student has any real activity data yet. */
  hasData: boolean;
  generatedAt: string;
}
