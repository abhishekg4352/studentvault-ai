"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CollectionRail } from "@/components/library/collection-rail";
import { ResourceCard } from "@/components/library/resource-card";
import { ResourceRow } from "@/components/library/resource-row";
import { UploadDialog } from "@/components/library/upload-dialog";
import { EmptyState } from "@/components/shared/EmptyState";
import type {
  LibraryOverview,
  LibraryResource,
  ResourceType,
} from "@/lib/library/types";
import { RESOURCE_TYPE_META } from "@/lib/library/types";
import { cn } from "@/lib/utils";

interface LibraryClientProps {
  overview: LibraryOverview;
}

type ViewMode = "grid" | "list";

export function LibraryClient({ overview }: LibraryClientProps) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<ViewMode>("grid");
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<ResourceType | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [resources, setResources] = useState<LibraryResource[]>(overview.all);
  const [collections, setCollections] = useState(overview.collections);

  const hasFilters = query.trim().length > 0 || !!subjectFilter || !!typeFilter;

  const filtered = useMemo(() => {
    if (!hasFilters) return resources;
    const q = query.trim().toLowerCase();
    return resources.filter((r) => {
      if (subjectFilter && r.subject_name !== subjectFilter) return false;
      if (typeFilter && r.resource_type !== typeFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        (r.summary ?? "").toLowerCase().includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q)) ||
        (r.keywords ?? []).some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [resources, hasFilters, query, subjectFilter, typeFilter]);

  function applyBookmarkChange(id: string, kind: "bookmark" | "favorite", active: boolean) {
    // optimistic update across resources + collections
    const flip = (list: LibraryResource[]) =>
      list.map((r) =>
        r.id === id
          ? {
              ...r,
              bookmarks: active
                ? [...new Set([...r.bookmarks, kind])]
                : r.bookmarks.filter((k) => k !== kind),
            }
          : r
      );
    setResources((prev) => flip(prev));
    setCollections((prev) =>
      prev.map((c) => ({ ...c, resources: flip(c.resources) }))
    );

    fetch(`/api/vault/resources/${id}/bookmark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, active }),
    }).catch(() => {
      // rollback on failure
      const flipBack = (list: LibraryResource[]) =>
        list.map((r) =>
          r.id === id
            ? {
                ...r,
                bookmarks: active
                  ? r.bookmarks.filter((k) => k !== kind)
                  : [...new Set([...r.bookmarks, kind])],
              }
            : r
        );
      setResources((prev) => flipBack(prev));
      setCollections((prev) =>
        prev.map((c) => ({ ...c, resources: flipBack(c.resources) }))
      );
    });
  }

  const clearFilters = () => {
    setQuery("");
    setSubjectFilter(null);
    setTypeFilter(null);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Sparkles className="h-6 w-6 text-primary" />
            Smart Vault
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your intelligent library — organized, analyzed and recommended by AI.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search resources, topics, tags…"
              className="w-full pl-9 pr-8 sm:w-72"
              aria-label="Search resources"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* View toggle */}
          <div className="flex rounded-xl border border-border/60 bg-background/60 p-0.5">
            <button
              type="button"
              onClick={() => setView("grid")}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                view === "grid"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                view === "list"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
          </div>

          <Button onClick={() => setUploadOpen(true)}>
            <UploadCloud className="mr-2 h-4 w-4" />
            Add
          </Button>
        </div>
      </div>

      {/* Filter chips */}
      {(overview.filters.subjects.length > 0 || overview.filters.types.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filter:
          </span>
          <button
            type="button"
            onClick={() => setSubjectFilter(null)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-all",
              subjectFilter === null
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground"
            )}
          >
            All subjects
          </button>
          {overview.filters.subjects.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSubjectFilter(subjectFilter === s.name ? null : s.name)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-all",
                subjectFilter === s.name
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground"
              )}
            >
              {s.name} · {s.count}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-border/60" />
          {overview.filters.types.map((t) => (
            <button
              key={t.type}
              type="button"
              onClick={() => setTypeFilter(typeFilter === t.type ? null : t.type)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-all",
                typeFilter === t.type
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground"
              )}
            >
              {RESOURCE_TYPE_META[t.type]?.label ?? t.type} · {t.count}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-destructive hover:bg-destructive/10"
            >
              <X className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>
      )}

      {/* Content */}
      {resources.length === 0 ? (
        <EmptyState
          icon="BookOpen"
          title="Your Smart Vault is empty"
          description="Upload a PDF, add a YouTube link, or save a GitHub repo — AI will organize everything automatically."
          actionLabel="Add your first resource"
          onAction={() => setUploadOpen(true)}
        />
      ) : hasFilters && filtered.length === 0 ? (
        <EmptyState
          icon="BookOpen"
          title="No matches"
          description={`Nothing found for "${query}" with the current filters.`}
          actionLabel="Clear filters"
          onAction={clearFilters}
        />
      ) : (
        <>
          {/* Collections (only when not filtering) */}
          {!hasFilters && collections.length > 0 && (
            <div className="space-y-8">
              {collections.map((c) => (
                <CollectionRail
                  key={c.id}
                  collection={c}
                  onToggleBookmark={(id, kind, active) =>
                    applyBookmarkChange(id, kind, active)
                  }
                />
              ))}
            </div>
          )}

          {/* All resources */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-lg font-semibold tracking-tight">
                {hasFilters ? "Search results" : "All resources"}
              </h2>
              <span className="text-xs text-muted-foreground">
                {filtered.length} of {resources.length}
              </span>
            </div>

            {view === "grid" ? (
              <motion.div
                layout
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {filtered.map((r, i) => (
                  <ResourceCard
                    key={r.id}
                    resource={r}
                    index={i}
                    onToggleBookmark={(id, kind, active) =>
                      applyBookmarkChange(id, kind, active)
                    }
                  />
                ))}
              </motion.div>
            ) : (
              <div className="space-y-2">
                {filtered.map((r, i) => (
                  <ResourceRow
                    key={r.id}
                    resource={r}
                    index={i}
                    onToggleBookmark={(id, kind, active) =>
                      applyBookmarkChange(id, kind, active)
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploaded={() => {
          window.location.reload();
        }}
      />
    </div>
  );
}
