"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { StudentProfile } from "@/lib/supabase/types";
import type { ProfileInput } from "@/lib/profile/profile";
import { ensureUserSubjects, ensureDashboardSettings } from "@/lib/dashboard/catalog";

/**
 * Fetch the current user's student profile from a server context.
 * Returns null when there's no profile row yet (fresh account).
 */
export async function getStudentProfile(): Promise<StudentProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("student_profile")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle<StudentProfile>();

  return data ?? null;
}

/**
 * Upsert the student's education profile. Used by both the onboarding wizard
 * (onboarding_completed = true) and the profile settings page (edit anytime).
 */
export async function saveStudentProfile(
  input: ProfileInput,
  opts?: { onboarding?: boolean; redirectTo?: string }
): Promise<{ error?: string; profile?: StudentProfile }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to save your profile." };
  }

  const payload: Record<string, unknown> = {
    user_id: user.id,
    education_level: input.education_level || null,
    class: input.class || null,
    board: input.board || null,
    medium: input.medium || null,
    stream: input.stream || null,
    stream_combination: input.stream_combination || null,
    degree: input.degree || null,
    university: input.university || null,
    branch: input.branch || null,
    semester: input.semester || null,
    competitive_exam: input.competitive_exam || null,
    placement_domain: input.placement_domain || null,
    preferred_language: input.preferred_language || null,
    career_goal: input.career_goal || null,
    onboarding_completed: opts?.onboarding ? true : input.onboarding_completed ?? true,
  };

  const { data: existing } = await supabase
    .from("student_profile")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle<{ id: string }>();

  let error: { message: string } | null = null;
  if (existing) {
  const res = await supabase
    .from("student_profile")
    .update(payload)
    .eq("user_id", user.id)
    .select("*")
    .single<StudentProfile>();
  error = res.error;
  if (error) return { error: error.message };
  await provisionDashboard(user.id, payload);
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  if (opts?.redirectTo) redirect(opts.redirectTo);
  return { profile: res.data ?? undefined };
}

  const res = await supabase
    .from("student_profile")
    .insert(payload)
    .select("*")
    .single<StudentProfile>();
  error = res.error;
  if (error) return { error: error.message };
  await provisionDashboard(user.id, payload);
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  if (opts?.redirectTo) redirect(opts.redirectTo);
  return { profile: res.data ?? undefined };
}

/**
 * Seed the profile-driven dashboard state (subjects + widget settings) right
 * after a profile is saved, so onboarding leads straight into a personalized
 * dashboard. Idempotent — safe to call on every edit.
 */
async function provisionDashboard(userId: string, payload: Record<string, unknown>): Promise<void> {
  const supabase = await createClient();
  await Promise.all([
    ensureUserSubjects(supabase, userId, {
      education_level: (payload.education_level as string) || "",
      class: (payload.class as string) ?? null,
      stream: (payload.stream as string) ?? null,
      stream_combination: (payload.stream_combination as string) ?? null,
      degree: (payload.degree as string) ?? null,
      branch: (payload.branch as string) ?? null,
      competitive_exam: (payload.competitive_exam as string) ?? null,
      placement_domain: (payload.placement_domain as string) ?? null,
    }),
    ensureDashboardSettings(supabase, userId, (payload.education_level as string) || null),
  ]);
}
