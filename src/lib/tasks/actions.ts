"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  daysBetween,
  localDateStr,
  rebuildDueAt,
  taskTimeToDate,
  type RecurringOption,
  type SimpleTask,
} from "./types";

// Rows are read back as SimpleTask (./types), which is the canonical
// simple-tasks shape. lib/supabase/types.ts now matches the schema, so insert
// and update payloads are type-checked rather than cast.

export interface CreateTaskInput {
  title: string;
  dueAt: string | null; // ISO timestamp or null (no timer)
  recurring: RecurringOption;
}

export async function createTask(input: CreateTaskInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const title = input.title.trim();
  if (!title) return { error: "Title is required" };

  const today = localDateStr();
  const recurring = input.recurring ?? "none";
  const dueAt = input.dueAt ?? null;

  let templateId: string | null = null;
  if (recurring !== "none") {
    const { data: template, error: templateError } = await supabase
      .from("academic_tasks")
      .insert({
        user_id: user.id,
        title,
        due_at: dueAt,
        status: "pending",
        task_date: today,
        recurring,
        reminder_fired: false,
      })
      .select("id")
      .single();
    if (templateError) return { error: templateError.message };
    templateId = template.id;
  }

  const { error } = await supabase.from("academic_tasks").insert({
    user_id: user.id,
    title,
    due_at: dueAt,
    status: "pending",
    task_date: today,
    recurring: "none",
    template_id: templateId,
    reminder_fired: false,
  });

  if (error) return { error: error.message };

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function toggleDone(taskId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: existing } = (await supabase
    .from("academic_tasks")
    .select("status")
    .eq("id", taskId)
    .eq("user_id", user.id)
    .maybeSingle<{ status: string }>()) as { data: { status: string } | null };

  if (!existing) return { error: "Task not found" };

  const completing = existing.status !== "completed";
  const { error } = await supabase
    .from("academic_tasks")
    .update({
      status: completing ? "completed" : "pending",
      done_on: completing ? localDateStr() : null,
    })
    .eq("id", taskId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteTask(taskId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: task } = (await supabase
    .from("academic_tasks")
    .select("template_id")
    .eq("id", taskId)
    .eq("user_id", user.id)
    .maybeSingle<{ template_id: string | null }>()) as {
    data: { template_id: string | null } | null;
  };

  if (!task) return { error: "Task not found" };

  // Deleting a recurring instance removes the whole series (incl. future days).
  const idToDelete = task.template_id ?? taskId;
  const { error } = await supabase
    .from("academic_tasks")
    .delete()
    .eq("id", idToDelete)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export interface EditTaskInput {
  title: string;
  time: string | null; // "HH:MM" local, or null to clear the timer
  recurring: RecurringOption;
}

/**
 * Edit a task's timer time and/or recurring setting.
 * Recurring edits apply to the whole series: the template (drives future
 * occurrences) and the edited instance itself. Turning recurring off stops
 * the series for good (future occurrences are removed), matching delete.
 */
export async function editTask(taskId: string, input: EditTaskInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: task } = (await supabase
    .from("academic_tasks")
    .select("title, task_date, recurring, template_id")
    .eq("id", taskId)
    .eq("user_id", user.id)
    .maybeSingle<SimpleTask>()) as { data: SimpleTask | null };
  if (!task) return { error: "Task not found" };

  const title = input.title?.trim() ?? task.title;
  if (!title) return { error: "Title is required" };

  const recurring = input.recurring ?? "none";
  const dueAt = input.time ? taskTimeToDate(task.task_date, input.time) : null;

  if (recurring === "none") {
    // Stop the series. Detach this instance FIRST (template_id → null) so it
    // survives; only then drop the template row, whose ON DELETE CASCADE
    // removes the remaining occurrences.
    const { error } = await supabase
      .from("academic_tasks")
      .update({
        template_id: null,
        recurring: "none",
        title,
        due_at: dueAt,
        reminder_fired: false,
      })
      .eq("id", taskId)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
    if (task.template_id) {
      await supabase
        .from("academic_tasks")
        .delete()
        .eq("id", task.template_id)
        .eq("user_id", user.id);
    }
  } else if (task.template_id) {
    // Series exists — update the template (future days) and this instance.
    const templateId = task.template_id;
    const { data: template } = (await supabase
      .from("academic_tasks")
      .select("task_date")
      .eq("id", templateId)
      .eq("user_id", user.id)
      .maybeSingle<{ task_date: string }>()) as {
      data: { task_date: string } | null;
    };
    const templateDue = input.time
      ? taskTimeToDate(template?.task_date ?? task.task_date, input.time)
      : null;
    const { error: tplErr } = await supabase
      .from("academic_tasks")
      .update({ title, due_at: templateDue, recurring })
      .eq("id", templateId)
      .eq("user_id", user.id);
    if (tplErr) return { error: tplErr.message };

    const { error } = await supabase
      .from("academic_tasks")
      .update({ title, due_at: dueAt, reminder_fired: false })
      .eq("id", taskId)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
  } else {
    // One-off → start a new recurring series.
    const { data: template, error: tplErr } = (await supabase
      .from("academic_tasks")
      .insert({
        user_id: user.id,
        title,
        due_at: dueAt,
        status: "pending",
        task_date: task.task_date,
        recurring,
        reminder_fired: false,
      })
      .select("id")
      .single()) as { data: { id: string } | null; error: unknown };
    if (tplErr || !template) return { error: "Could not create recurring template" };

    const { error } = await supabase
      .from("academic_tasks")
      .update({
        template_id: template.id,
        title,
        due_at: dueAt,
        reminder_fired: false,
      })
      .eq("id", taskId)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
  }

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function markReminderFired(taskId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  await supabase
    .from("academic_tasks")
    .update({ reminder_fired: true })
    .eq("id", taskId)
    .eq("user_id", user.id);

  return { success: true };
}

/**
 * Ensure every recurring task has an instance for today. Runs on page load.
 * Daily → always ensure today. Weekly → ensure if the last instance is 7+ days old.
 */
export async function runDailyRollover(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const today = localDateStr();

  const { data: templates } = (await supabase
    .from("academic_tasks")
    .select("*")
    .eq("user_id", user.id)
    .in("recurring", ["daily", "weekly"])) as {
    data: SimpleTask[] | null;
    error: unknown;
  };
  if (!templates || templates.length === 0) return;

  const { data: instances } = (await supabase
    .from("academic_tasks")
    .select("id, template_id, task_date")
    .eq("user_id", user.id)
    .not("template_id", "is", null)) as {
    data: { template_id: string; task_date: string }[] | null;
    error: unknown;
  };

  const perTemplate = new Map<string, Set<string>>();
  for (const inst of instances ?? []) {
    if (!perTemplate.has(inst.template_id))
      perTemplate.set(inst.template_id, new Set());
    perTemplate.get(inst.template_id)!.add(inst.task_date);
  }

  const rows: Record<string, unknown>[] = [];
  for (const t of templates) {
    const dates = perTemplate.get(t.id) ?? new Set<string>();
    const shouldCreate =
      t.recurring === "daily"
        ? !dates.has(today)
        : ![...dates].some((d) => daysBetween(d, today) < 7);
    if (!shouldCreate) continue;

    rows.push({
      user_id: user.id,
      title: t.title,
      due_at: rebuildDueAt(t.due_at, today),
      status: "pending",
      task_date: today,
      recurring: "none",
      template_id: t.id,
      reminder_fired: false,
    });
  }

  if (rows.length === 0) return;

  // Unique index on (template_id, task_date) guards against duplicate rollovers.
  await supabase
    .from("academic_tasks")
    .upsert(rows, {
      onConflict: "academic_tasks_template_task_date_idx",
      ignoreDuplicates: true,
    });
}
