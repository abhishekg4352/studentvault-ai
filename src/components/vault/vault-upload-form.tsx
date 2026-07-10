"use client";

import { useState } from "react";
import { Loader2, Upload, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function VaultUploadForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const result = await res.json() as { success?: boolean; error?: string; documentId?: string };

      if (!res.ok || result.error) {
        setError(result.error ?? "Upload failed");
      } else {
        setSuccess(true);
        (document.getElementById("vault-upload-form") as HTMLFormElement)?.reset();
      }
    } catch {
      setError("Network error — please try again");
    }
    setLoading(false);
  }

  return (
    <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-background via-background to-primary/5 shadow-lg shadow-primary/5">
      {/* Glossy overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.03] to-transparent" />
      <CardHeader className="relative">
        <CardTitle className="flex items-center gap-2 text-xl">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <Upload className="h-5 w-5 text-primary" />
          </div>
          Upload Document
        </CardTitle>
        <CardDescription>
          Supported: PDF, TXT, MD, and images (max 100 MB)
        </CardDescription>
      </CardHeader>
      <CardContent className="relative">
        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
            <div>
              <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                Document uploaded successfully!
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                You can find it in your vault.
              </p>
            </div>
          </div>
        )}
        <form id="vault-upload-form" action={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="file" className="text-sm font-medium">
              File <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                id="file"
                name="file"
                type="file"
                accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp"
                required
                className={cn(
                  "file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/20",
                  "cursor-pointer transition-colors"
                )}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="title" className="text-sm font-medium">Title (optional)</Label>
            <Input id="title" name="title" placeholder="Document title" className="transition-all focus:ring-2 focus:ring-primary/20" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="course" className="text-sm font-medium">Course (optional)</Label>
              <Input id="course" name="course" placeholder="CS 101" className="transition-all focus:ring-2 focus:ring-primary/20" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description" className="text-sm font-medium">Description (optional)</Label>
              <Input id="description" name="description" placeholder="Brief description" className="transition-all focus:ring-2 focus:ring-primary/20" />
            </div>
          </div>
          <Button type="submit" disabled={loading} className="relative w-full overflow-hidden sm:w-auto">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Upload to Vault
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
