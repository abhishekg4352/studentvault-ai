"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createTask } from "@/lib/tasks/actions";
import {
  localDateStr,
  taskTimeToDate,
  type RecurringOption,
} from "@/lib/tasks/types";

export function SimpleTaskForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [recurring, setRecurring] = useState<RecurringOption>("none");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setError(null);
    const dueAt = time ? taskTimeToDate(localDateStr(), time) : null;
    const result = await createTask({ title: trimmed, dueAt, recurring });
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setTitle("");
    setTime("");
    setRecurring("none");
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-border/50 bg-background/40 p-4 backdrop-blur-md"
    >
      {error && (
        <p className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task name… e.g. Finish physics assignment"
          aria-label="Task name"
          className="h-10 flex-1"
          maxLength={120}
        />
        <div className="flex items-center gap-2">
          <Input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            aria-label="Timer time (optional)"
            className="h-10 w-36"
          />
          <Select
            value={recurring}
            onValueChange={(v) => setRecurring(v as RecurringOption)}
          >
            <SelectTrigger className="h-10 w-32" aria-label="Recurring">
              <Repeat className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              <SelectValue placeholder="Once" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Once</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit" disabled={submitting} className="h-10 px-4">
            <Plus className="mr-1.5 h-4 w-4" />
            Add
          </Button>
        </div>
      </div>
    </form>
  );
}
