"use client";

import type { ComponentType } from "react";
import type {
  DashboardDefinition,
  DashboardSections,
  WidgetId,
} from "@/lib/dashboard/types";

import { WelcomeHeader } from "@/components/dashboard/welcome-header";
import { SmartMetrics } from "@/components/dashboard/smart-metrics";
import { TodayFocus } from "@/components/dashboard/today-focus";
import { Recommendations } from "@/components/dashboard/recommendations";
import { SubjectGrid } from "@/components/dashboard/subject-grid";
import { ResourcesPanel } from "@/components/dashboard/resources-panel";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { WeeklyProgress } from "@/components/dashboard/weekly-progress";
import { LearningScore } from "@/components/dashboard/learning-score";
import { AttendancePanel } from "@/components/dashboard/attendance-panel";
import { ProfileLinks } from "@/components/dashboard/profile-links";

// ============================================================================
// Widget registry — maps the widget ids stored in the database template to
// their renderer. Adding a NEW widget type = add it here + insert it into a
// dashboard template row. The dashboard page itself never changes.
// ============================================================================

export interface WidgetRendererProps {
  sections: DashboardSections;
  definition: DashboardDefinition;
  index: number;
}

type WidgetRenderer = ComponentType<WidgetRendererProps>;

const REGISTRY: Record<WidgetId, WidgetRenderer> = {
  welcome: ({ sections, definition }) => (
    <WelcomeHeader
      userName={definition.userName}
      profileSummary={sections.welcome.profileSummary}
      profileHref={sections.welcome.profileHref}
      goal={sections.welcome.goal}
      hasData={definition.hasData}
      educationLevel={definition.educationLevel}
    />
  ),
  "smart-metrics": ({ sections }) => <SmartMetrics cards={sections.smartCards} />,
  "today-focus": ({ sections, index }) => <TodayFocus items={sections.focus} index={index} />,
  recommendations: ({ sections, index }) => (
    <Recommendations items={sections.recommendations} index={index} />
  ),
  subjects: ({ sections, index }) => <SubjectGrid subjects={sections.subjects} index={index} />,
  resources: ({ sections, index }) => <ResourcesPanel items={sections.resources} index={index} />,
  activity: ({ sections, index }) => <RecentActivity items={sections.activity} index={index} />,
  "quick-actions": ({ sections, index }) => (
    <QuickActions actions={sections.quickActions} index={index} />
  ),
  "weekly-progress": ({ sections, index }) => (
    <WeeklyProgress days={sections.weekly} index={index} />
  ),
  "learning-score": ({ sections, index }) => (
    <LearningScore
      score={sections.learningScore.score}
      label={sections.learningScore.label}
      caption={sections.learningScore.caption}
      index={index}
    />
  ),
  attendance: ({ sections, index }) => <AttendancePanel data={sections.attendance} index={index} />,
  "profile-links": ({ sections, index }) => (
    <ProfileLinks sections={sections.profileLinks} index={index} />
  ),
};

export function isKnownWidget(id: string): id is WidgetId {
  return id in REGISTRY;
}

export function WidgetRenderer({ id, ...props }: WidgetRendererProps & { id: string }) {
  const Renderer = isKnownWidget(id) ? REGISTRY[id] : null;
  if (!Renderer) return null;
  return <Renderer {...props} />;
}
