"use client";

import { useCallback, useRef, useState } from "react";
import {
  CheckCircle2,
  FileUp,
  Link2,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploaded: (resourceId: string | null) => void;
}

type Tab = "file" | "link";

export function UploadDialog({ open, onOpenChange, onUploaded }: UploadDialogProps) {
  const [tab, setTab] = useState<Tab>("file");
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setFile(null);
    setTitle("");
    setDescription("");
    setUrl("");
    setError(null);
    setDone(false);
  };

  const handleClose = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      setFile(dropped);
      if (!title) setTitle(dropped.name.replace(/\.[^.]+$/, ""));
    }
  }, [title]);

  async function handleUpload() {
    if (tab === "file") {
      if (!file) {
        setError("Choose or drop a file first");
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const formData = new FormData();
        formData.append("file", file);
        if (title.trim()) formData.append("title", title.trim());
        if (description.trim()) formData.append("description", description.trim());
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const result = (await res.json()) as {
          ok?: boolean;
          error?: string;
          resourceId?: string | null;
          aiStatus?: string;
        };
        if (!res.ok || !result.ok || result.error) {
          setError(result.error ?? "Upload failed");
        } else {
          setDone(true);
          onUploaded(result.resourceId ?? null);
          // Auto-analyze: fire the AI organizer in the background.
          if (result.resourceId) {
            fetch(`/api/vault/resources/${result.resourceId}/analyze`, {
              method: "POST",
            }).catch(() => {});
          }
          setTimeout(() => handleClose(false), 1200);
        }
      } catch {
        setError("Network error — please try again");
      } finally {
        setLoading(false);
      }
      return;
    }

    // link tab
    if (!url.trim()) {
      setError("Paste a URL first");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/vault/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          title: title.trim() || null,
          description: description.trim() || null,
        }),
      });
      const result = (await res.json()) as {
        ok?: boolean;
        error?: string;
        resourceId?: string;
      };
      if (!res.ok || !result.ok || result.error) {
        setError(result.error ?? "Failed to add link");
      } else {
        setDone(true);
        onUploaded(result.resourceId ?? null);
        // Auto-analyze link resources too.
        if (result.resourceId) {
          fetch(`/api/vault/resources/${result.resourceId}/analyze`, {
            method: "POST",
          }).catch(() => {});
        }
        setTimeout(() => handleClose(false), 1200);
      }
    } catch {
      setError("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-primary" />
            Add to Smart Vault
          </DialogTitle>
          <DialogDescription>
            Upload a file or paste a link. AI organizes it automatically.
          </DialogDescription>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex rounded-xl bg-muted p-1">
          {(
            [
              { id: "file", label: "Upload file", icon: FileUp },
              { id: "link", label: "Paste link", icon: Link2 },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setError(null);
              }}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                tab === t.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {tab === "file" ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-all",
                dragging
                  ? "border-primary bg-primary/5 scale-[1.01]"
                  : "border-border hover:border-primary/40 hover:bg-muted/50"
              )}
            >
              <input
                ref={inputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFile(f);
                    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
                  }
                }}
              />
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                <UploadCloud className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">
                  {file ? file.name : "Drag & drop or click to browse"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {file
                    ? `${(file.size / 1024 / 1024).toFixed(1)} MB — ready to upload`
                    : "PDF, PPT, DOCX, images, video, audio, ZIP & code"}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="link-url">URL</Label>
              <Input
                id="link-url"
                placeholder="https://youtube.com/… or https://github.com/…"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                YouTube, GitHub, Google Drive and any website are supported.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="res-title">Title (optional)</Label>
            <Input
              id="res-title"
              placeholder="Resource title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="res-desc">Description (optional)</Label>
            <Textarea
              id="res-desc"
              placeholder="What is this about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          {error && (
            <p className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
              {error}
            </p>
          )}
          {done && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Added to your vault!
            </p>
          )}

          <Button onClick={handleUpload} disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {tab === "file" ? "Uploading…" : "Adding link…"}
              </>
            ) : (
              <>
                <UploadCloud className="mr-2 h-4 w-4" />
                {tab === "file" ? "Upload to Vault" : "Add to Vault"}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
