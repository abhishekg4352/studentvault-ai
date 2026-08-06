import { createClient } from "@/lib/supabase/server";
import { runDailyRollover } from "@/lib/tasks/actions";
import { SimpleTaskForm } from "@/components/tasks/SimpleTaskForm";
import { SimpleTaskList } from "@/components/tasks/SimpleTaskList";
import { PreviousTasks } from "@/components/tasks/PreviousTasks";
import { daysAgo, localDateStr, type SimpleTask } from "@/lib/tasks/types";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  // Bring recurring tasks into today's list (idempotent)
  await runDailyRollover();

  const today = localDateStr();
  const weekAgo = daysAgo(6);

  const { data: todayTasks } = (await supabase
    .from("academic_tasks")
    .select("*")
    .eq("user_id", user.id)
    .eq("task_date", today)
    .eq("recurring", "none")
    .order("status", { ascending: true })
    .order("due_at", { ascending: true, nullsFirst: false })) as {
    data: SimpleTask[] | null;
    error: unknown;
  };

  // Instances store recurring="none"; carry the series' effective recurring
  // value in so the list can show the Daily/Weekly badge and edit dropdown.
  const { data: templates } = (await supabase
    .from("academic_tasks")
    .select("id, recurring")
    .eq("user_id", user.id)
    .in("recurring", ["daily", "weekly"])) as {
    data: { id: string; recurring: string }[] | null;
    error: unknown;
  };
  const recurringByTemplate = new Map(
    (templates ?? []).map((t) => [t.id, t.recurring])
  );
  const todayWithRecurring = (todayTasks ?? []).map((t) => ({
    ...t,
    recurring: (recurringByTemplate.get(t.template_id ?? "") ??
      t.recurring) as SimpleTask["recurring"],
  }));

  const { data: historyTasks } = (await supabase
    .from("academic_tasks")
    .select("*")
    .eq("user_id", user.id)
    .gte("task_date", weekAgo)
    .lt("task_date", today)
    .order("task_date", { ascending: false })
    .order("due_at", { ascending: true })) as {
    data: SimpleTask[] | null;
    error: unknown;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
        <p className="mt-1 text-muted-foreground">
          Add a task for today — mark it done before the timer runs out. Each
          day starts fresh; yesterday&apos;s tasks move to Previous Tasks (kept
          for 7 days).
        </p>
      </div>

      <SimpleTaskForm />
      <SimpleTaskList tasks={todayWithRecurring} />
      <PreviousTasks tasks={historyTasks ?? []} />
    </div>
  );
}
