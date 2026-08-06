"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Archive,
  ArrowLeft,
  Bookmark,
  Brain,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Heart,
  Loader2,
  MessagesSquare,
  Pin,
  Share2,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ResourceCard } from "@/components/library/resource-card";
import { getIcon } from "@/components/dashboard/icon-map";
import type { LibraryResource, ResourceType } from "@/lib/library/types";
import { RESOURCE_TYPE_META } from "@/lib/library/types";
import { cn } from "@/lib/utils";

interface ResourceDetailClientProps {
  resource: LibraryResource;
  related: LibraryResource[];
  recommendations: LibraryResource[];
  shareUrl: string;
}

const BOOKMARK_BUTTONS = [
  { kind: "bookmark", label: "Bookmark", icon: Bookmark },
  { kind: "favorite", label: "Favorite", icon: Heart },
  { kind: "pin", label: "Pin", icon: Pin },
  { kind: "complete", label: "Complete", icon: CheckCircle2 },
  { kind: "archive", label: "Archive", icon: Archive },
] as const;

export function ResourceDetailClient({
  resource: initial,
  related,
  recommendations,
  shareUrl,
}: ResourceDetailClientProps) {
  const [resource, setResource] = useState(initial);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(initial.my_progress ?? 0);
  const [copied, setCopied] = useState(false);

  const meta = RESOURCE_TYPE_META[resource.resource_type as ResourceType] ?? RESOURCE_TYPE_META.link;
  const TypeIcon = getIcon(meta.icon);

  // Record a view when the page opens.
  useEffect(() => {
    fetch(`/api/vault/resources/${resource.id}/view`, { method: "POST" }).catch(() => {});
  }, [resource.id]);

  const isOwner = resource.is_owner;
  const isComplete = resource.is_completed || resource.bookmarks.includes("complete");

  function toggleBookmark(kind: "bookmark" | "favorite" | "pin" | "complete" | "archive") {
    const active = !resource.bookmarks.includes(kind);
    setResource((prev) => ({
      ...prev,
      bookmarks: active
        ? [...new Set([...prev.bookmarks, kind])]
        : prev.bookmarks.filter((k) => k !== kind),
      is_completed: kind === "complete" ? active : prev.is_completed,
      is_archived: kind === "archive" ? active : prev.is_archived,
      is_pinned: kind === "pin" ? active : prev.is_pinned,
    }));
    fetch(`/api/vault/resources/${resource.id}/bookmark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, active }),
    }).catch(() => {});
  }

  async function handleAnalyze() {
    setAnalyzing(true);
    try {
      const res = await fetch(`/api/vault/resources/${resource.id}/analyze`, {
        method: "POST",
      });
      const result = (await res.json()) as { ok?: boolean; data?: { status?: string }; error?: string };
      if (res.ok && result.ok) {
        window.location.reload();
        return;
      }
    } catch {
      // fall through — show reload prompt
    }
    setAnalyzing(false);
  }

  async function handleShare(scope: "private" | "friends" | "public" | "class" | "university") {
    const res = await fetch(`/api/vault/resources/${resource.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shareScope: scope }),
    });
    if (res.ok) {
      setResource((prev) => ({ ...prev, share_scope: scope }));
    }
  }

  async function handleDelete() {
    const res = await fetch(`/api/vault/resources/${resource.id}`, { method: "DELETE" });
    if (res.ok) {
      window.location.href = "/vault";
    }
  }

  async function handleDownload() {
    if (!resource.document_id) {
      if (resource.url) window.open(resource.url, "_blank", "noopener,noreferrer");
      return;
    }
    const res = await fetch(`/api/documents/${resource.document_id}/download`);
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = resource.title;
      a.click();
      URL.revokeObjectURL(url);
    }
  }

  const previewUrl = useMemo(() => {
    if (resource.url) return resource.url;
    if (resource.document_id) {
      return `/api/documents/${resource.document_id}/download`;
    }
    return null;
  }, [resource.url, resource.document_id]);

  const canEmbed =
    resource.resource_type === "pdf" ||
    resource.resource_type === "image" ||
    resource.resource_type === "txt";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const readingLabel =
    resource.estimated_reading_minutes != null
      ? resource.estimated_reading_minutes < 60
        ? `${resource.estimated_reading_minutes} min read`
        : `${Math.round(resource.estimated_reading_minutes / 60)}h ${resource.estimated_reading_minutes % 60}m read`
      : null;

  const importantTopics = Array.isArray(resource.important_topics)
    ? (resource.important_topics as { topic?: string; weight?: number }[])
    : [];

  return (
    <div className="space-y-8">
      {/* Back */}
      <Link
        href="/vault"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Smart Vault
      </Link>

      {/* Header */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl", meta.tint)}>
              <TypeIcon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold tracking-tight">
                {resource.title}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {resource.subject_name ?? "General"}
                {resource.topic_name ? ` · ${resource.topic_name}` : ""}
                {resource.subtopic_name ? ` · ${resource.subtopic_name}` : ""}
              </p>
            </div>
          </div>

          {/* chips */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className={cn(meta.tint, "border-0")}>
              {meta.label}
            </Badge>
            {resource.difficulty && <Badge variant="secondary">{resource.difficulty}</Badge>}
            {resource.language && <Badge variant="secondary">{resource.language}</Badge>}
            {resource.education_level && (
              <Badge variant="secondary">{resource.education_level}</Badge>
            )}
            {resource.share_scope !== "private" && (
              <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                {resource.share_scope}
              </Badge>
            )}
            {isComplete && (
              <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                ✓ Completed
              </Badge>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {resource.ai_status === "pending" || resource.ai_status === "analyzing" || resource.ai_status === "failed" ? (
            <Button
              variant="outline"
              onClick={handleAnalyze}
              disabled={analyzing || resource.ai_status === "analyzing"}
              className="border-violet-500/30 text-violet-600 hover:bg-violet-500/10 dark:text-violet-400"
            >
              {analyzing || resource.ai_status === "analyzing" ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing…
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  {resource.ai_status === "failed" ? "Retry AI analysis" : "Analyze with AI"}
                </>
              )}
            </Button>
          ) : (
            <Badge variant="secondary" className="border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <Sparkles className="mr-1 h-3 w-3" />
              AI organized
            </Badge>
          )}

          <Button variant="outline" onClick={handleDownload}>
            <Download className="mr-2 h-4 w-4" />
            {resource.url ? "Open" : "Download"}
          </Button>

          <Button variant="outline" onClick={copyLink}>
            <Share2 className="mr-2 h-4 w-4" />
            {copied ? "Copied!" : "Share"}
          </Button>

          {isOwner && (
            <Button
              variant="ghost"
              onClick={handleDelete}
              className="text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Body grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Preview */}
          {canEmbed && previewUrl ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="overflow-hidden rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl"
            >
              {resource.resource_type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt={resource.title}
                  className="max-h-[480px] w-full object-contain"
                />
              ) : (
                <iframe
                  src={previewUrl}
                  title={resource.title}
                  className="h-[520px] w-full"
                />
              )}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-card/60 p-10 text-center backdrop-blur-xl"
            >
              <span className={cn("flex h-16 w-16 items-center justify-center rounded-3xl", meta.tint)}>
                <TypeIcon className="h-8 w-8" />
              </span>
              <p className="text-sm font-medium">
                {resource.resource_type === "youtube"
                  ? "YouTube video"
                  : resource.resource_type === "github"
                    ? "GitHub repository"
                    : resource.resource_type === "drive"
                      ? "Google Drive file"
                      : "External resource"}
              </p>
              {resource.url && (
                <Button asChild variant="outline">
                  <a href={resource.url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open externally
                  </a>
                </Button>
              )}
              {resource.document_id && (
                <Button asChild>
                  <Link href={`/workspace/${resource.document_id}`}>
                    <MessagesSquare className="mr-2 h-4 w-4" />
                    Open AI workspace
                  </Link>
                </Button>
              )}
            </motion.div>
          )}

          {/* Summary */}
          {resource.summary && (
            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-xl">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-violet-500" />
                AI Summary
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {resource.summary}
              </p>
            </div>
          )}

          {/* Important topics */}
          {importantTopics.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-xl">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Target className="h-4 w-4 text-rose-500" />
                Important Topics
              </h2>
              <div className="space-y-2">
                {importantTopics.map((t) => (
                  <div key={t.topic} className="flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-500"
                        style={{ width: `${Math.min(100, (t.weight ?? 5) * 10)}%` }}
                      />
                    </div>
                    <span className="w-40 truncate text-right text-xs text-muted-foreground">
                      {t.topic}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Keywords / tags */}
          {((resource.keywords ?? []).length > 0 || resource.tags.length > 0) && (
            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-xl">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <FolderOpen className="h-4 w-4 text-sky-500" />
                Keywords & tags
              </h2>
              <div className="flex flex-wrap gap-2">
                {[...new Set([...(resource.keywords ?? []), ...resource.tags])].map((k) => (
                  <Badge key={k} variant="secondary">
                    {k}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {resource.document_id && (
              <>
                <QuickAction icon={MessagesSquare} label="Chat with PDF" href={`/workspace/${resource.document_id}`} />
                <QuickAction icon={Target} label="Quiz" href={`/workspace/${resource.document_id}`} />
                <QuickAction icon={FileText} label="Notes" href={`/workspace/${resource.document_id}`} />
              </>
            )}
            <QuickAction icon={Share2} label="Share" onClick={copyLink} />
            <QuickAction icon={Download} label="Download" onClick={handleDownload} />
            <QuickAction icon={Brain} label="AI Tutor" href="/chat" />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Stats */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-xl">
            <h2 className="mb-3 text-sm font-semibold">Details</h2>
            <dl className="space-y-2.5 text-sm">
              <Stat label="Type" value={meta.label} />
              {readingLabel && <Stat label="Reading time" value={readingLabel} />}
              <Stat label="Views" value={String(resource.view_count)} />
              <Stat label="Added" value={new Date(resource.created_at).toLocaleDateString()} />
              {resource.source_name && <Stat label="Source" value={resource.source_name} />}
              {resource.branch && <Stat label="Branch" value={resource.branch} />}
              {resource.semester && <Stat label="Semester" value={resource.semester} />}
            </dl>

            {/* Progress */}
            <div className="mt-4">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Reading progress</span>
                <span className="font-medium">{Math.round(progress)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-violet-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-2 flex gap-2">
                {[25, 50, 75, 100].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setProgress(p);
                      fetch(`/api/vault/resources/${resource.id}/progress`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ completionPercentage: p }),
                      }).catch(() => {});
                    }}
                    className={cn(
                      "flex-1 rounded-lg border py-1 text-[11px] font-medium transition-all",
                      progress >= p
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border/60 text-muted-foreground hover:border-primary/30"
                    )}
                  >
                    {p}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bookmark toolbar */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-xl">
            <h2 className="mb-3 text-sm font-semibold">Save & organize</h2>
            <div className="grid grid-cols-2 gap-2">
              {BOOKMARK_BUTTONS.map(({ kind, label, icon: BIcon }) => {
                const active = resource.bookmarks.includes(kind);
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => toggleBookmark(kind)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all",
                      active
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                    )}
                  >
                    <BIcon className={cn("h-3.5 w-3.5", active && "fill-current")} />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Share */}
          {isOwner && (
            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-xl">
              <h2 className="mb-3 text-sm font-semibold">Sharing</h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["private", "Private"],
                    ["friends", "Friends"],
                    ["public", "Public"],
                    ["class", "Class"],
                    ["university", "University"],
                  ] as const
                ).map(([scope, label]) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => handleShare(scope)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-all",
                      resource.share_scope === scope
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border/60 text-muted-foreground hover:border-primary/30"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Public, class and university resources are visible to other students.
              </p>
            </div>
          )}

          {/* AI badge when done */}
          {resource.ai_status === "done" && resource.ai_metadata && (
            <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4 text-xs text-muted-foreground">
              <p className="mb-1 flex items-center gap-1.5 font-medium text-violet-600 dark:text-violet-400">
                <Sparkles className="h-3.5 w-3.5" />
                AI analysis complete
              </p>
              Analyzed{" "}
              {typeof resource.ai_metadata === "object" &&
              resource.ai_metadata &&
              "analyzedAt" in resource.ai_metadata
                ? new Date(
                    String((resource.ai_metadata as { analyzedAt?: string }).analyzedAt)
                  ).toLocaleDateString()
                : "recently"}
              .
            </div>
          )}
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Eye className="h-5 w-5 text-primary" />
            Related resources
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r, i) => (
              <ResourceCard key={r.id} resource={r} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* Recommended for you */}
      {recommendations.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Sparkles className="h-5 w-5 text-violet-500" />
            Recommended for you
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recommendations.map((r, i) => (
              <ResourceCard key={r.id} resource={r} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate text-right font-medium">{value}</dd>
    </div>
  );
}

function QuickAction({
  icon: Icon,
  label,
  href,
  onClick,
}: {
  icon: typeof Brain;
  label: string;
  href?: string;
  onClick?: () => void;
}) {
  const cls =
    "group flex flex-col items-center justify-center gap-2 rounded-2xl border border-border/60 bg-card/60 p-4 text-center backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-card hover:shadow-lg";
  const inner = (
    <>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-110">
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-xs font-medium">{label}</span>
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}
