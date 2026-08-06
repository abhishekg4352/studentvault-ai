"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus, Upload } from "lucide-react";
import { uploadPaper } from "@/app/(app)/papers/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAPER_TYPES } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface PaperUploadFormProps {
  /** Subject the form is locked to (when opened inside a folder). */
  subject?: string | null;
}

export function PaperUploadForm({ subject = null }: PaperUploadFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [examType, setExamType] = useState("midterm");
  const [freeSubject, setFreeSubject] = useState("");

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setSuccess(false);
    formData.set("examType", examType);
    if (subject) formData.set("subject", subject);

    const result = await uploadPaper(formData);

    if (result?.error) {
      setError(result.error);
    } else {
      setSuccess(true);
      (document.getElementById("paper-upload-form") as HTMLFormElement)?.reset();
      setFreeSubject("");
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <form id="paper-upload-form" action={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">
          Paper uploaded successfully!
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="file">PDF File *</Label>
          <Input id="file" name="file" type="file" accept=".pdf" required />
        </div>

        {subject ? (
          <div className="min-w-0 flex-1 space-y-2">
            <Label>Subject folder</Label>
            <div className="flex h-10 items-center gap-2 rounded-md border border-border/60 bg-muted/40 px-3 text-sm font-medium">
              <FolderPlus className="h-4 w-4 text-primary" />
              <span className="truncate">{subject}</span>
            </div>
            <input type="hidden" name="subject" value={subject} />
          </div>
        ) : (
          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="subject">
              New subject folder (or add to one above) *
            </Label>
            <Input
              id="subject"
              name="subject"
              value={freeSubject}
              onChange={(e) => setFreeSubject(e.target.value)}
              placeholder="e.g. Data Structures"
              required
              className="h-10"
            />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="title">Paper title *</Label>
          <Input
            id="title"
            name="title"
            placeholder="e.g. DS 2024 Final"
            required
            className="h-10"
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-2">
          <Label>Exam type</Label>
          <Select value={examType} onValueChange={setExamType}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAPER_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="year">Year</Label>
          <Input
            id="year"
            name="year"
            type="number"
            placeholder="2024"
            min={2000}
            max={2030}
            className="h-10"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="courseCode">Course code</Label>
          <Input
            id="courseCode"
            name="courseCode"
            placeholder="CS 201"
            className="h-10"
          />
        </div>
        <Button type="submit" disabled={loading} className="sm:ml-1">
          <Upload className={cn("h-4 w-4", loading && "animate-pulse")} />
          {loading ? "Uploading…" : "Upload"}
        </Button>
      </div>
    </form>
  );
}
