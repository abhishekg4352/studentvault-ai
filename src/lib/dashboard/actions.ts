"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";

// ============================================================================
// Dashboard server actions — the write-side of the engine. Kept deliberately
// small: everything is an upsert into a dedicated table so the dashboard
// always renders from the database.
// ============================================================================

/** Dismiss a recommendation so it no longer shows on the dashboard. */
export async function dismissRecommendation(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const { error } = await supabase
    .from("recommendations")
    .update({ dismissed: true })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return {};
}

/** Mark all current recommendations as dismissed (forces a fresh batch). */
export async function refreshRecommendations(): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const { error } = await supabase
    .from("recommendations")
    .update({ dismissed: true })
    .eq("user_id", user.id)
    .eq("dismissed", false);

  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return {};
}

/**
 * Record a completed focus session (called by the pomodoro timer). Feeds
 * "Hours studied", the weekly chart and the study streak.
 */
export async function recordStudySession(input: {
  minutes: number;
  subject?: string;
  source?: string;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const minutes = Math.max(1, Math.round(input.minutes));
  if (!Number.isFinite(minutes)) return { error: "Invalid duration." };

  const { error } = await supabase.from("study_sessions").insert({
    user_id: user.id,
    minutes,
    subject: input.subject?.trim() || null,
    source: input.source ?? "pomodoro",
    started_at: new Date().toISOString(),
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return {};
}

/**
 * Persist a tool calculation snapshot (attendance, gpa, …). One row per
 * user + key — the dashboard reads the latest value.
 */
export async function saveStudentMetric(key: string, value: Json): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const { error } = await supabase.from("student_metrics").upsert(
    { user_id: user.id, key, value },
    { onConflict: "user_id,key" }
  );

  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return {};
}

/** Persist the user's widget layout preferences (order + hidden widgets). */
export async function saveDashboardSettings(input: {
  widgetOrder?: string[];
  hiddenWidgets?: string[];
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const { data: existing } = await supabase
    .from("dashboard_settings")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle<{ id: string }>();

  if (existing) {
    const { error } = await supabase
      .from("dashboard_settings")
      .update({
        widget_order: input.widgetOrder ?? [],
        hidden_widgets: input.hiddenWidgets ?? [],
      })
      .eq("user_id", user.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("dashboard_settings").insert({
      user_id: user.id,
      widget_order: input.widgetOrder ?? [],
      hidden_widgets: input.hiddenWidgets ?? [],
    });
    if (error) return { error: error.message };
  }

  revalidatePath("/dashboard");
  return {};
}
