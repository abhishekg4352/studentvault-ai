"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { uploadPaper } from "@/app/(app)/papers/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

export function PaperUploadForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [examType, setExamType] = useState("midterm");

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setSuccess(false);
    formData.set("examType", examType);

    const result = await uploadPaper(formData);

    if (result?.error) {
      setError(result.error);
    } else {
      setSuccess(true);
      (document.getElementById("paper-upload-form") as HTMLFormElement)?.reset();
    }
    setLoading(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Upload Previous Paper
        </CardTitle>
        <CardDescription>Share past exam papers with the community</CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">
            Paper uploaded successfully!
          </div>
        )}
        <form id="paper-upload-form" action={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="file">PDF File</Label>
            <Input id="file" name="file" type="file" accept=".pdf" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="CS 101 Final Exam 2024" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject">Subject</Label>
            <Input id="subject" name="subject" placeholder="Computer Science" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="courseCode">Course Code</Label>
            <Input id="courseCode" name="courseCode" placeholder="CS 101" />
          </div>
          <div className="space-y-2">
            <Label>Exam Type</Label>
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
          <div className="space-y-2">
            <Label htmlFor="year">Year</Label>
            <Input id="year" name="year" type="number" placeholder="2024" min={2000} max={2030} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="semester">Semester</Label>
            <Input id="semester" name="semester" placeholder="Fall, Spring, etc." />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Uploading..." : "Upload Paper"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
