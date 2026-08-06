import type { Resource } from "@/lib/supabase/types";

// ============================================================================
// Smart Vault domain types — the client-facing shapes of the library.
// ============================================================================

export type ResourceType =
  | "pdf"
  | "ppt"
  | "docx"
  | "txt"
  | "image"
  | "video"
  | "audio"
  | "link"
  | "github"
  | "drive"
  | "youtube"
  | "zip"
  | "code";

export type ShareScope = "private" | "friends" | "public" | "class" | "university";

export type BookmarkKind = "bookmark" | "favorite" | "pin" | "complete" | "archive";

export type AiStatus = "pending" | "analyzing" | "done" | "failed" | "skipped";

export type SortKey =
  | "recent"
  | "viewed"
  | "popular"
  | "difficulty"
  | "title"
  | "reading";

/** Enriched resource returned by the library to the UI. */
export interface LibraryResource extends Resource {
  subject_name: string | null;
  topic_name: string | null;
  subtopic_name: string | null;
  tags: string[];
  bookmarks: BookmarkKind[];
  my_progress: number | null; // completion percentage from history
  last_opened_at: string | null;
  is_owner: boolean;
}

export interface LibraryFilters {
  query?: string;
  resourceTypes?: ResourceType[];
  subjectId?: string;
  educationLevel?: string;
  difficulty?: string;
  tag?: string;
  scope?: "own" | "shared" | "all";
  sort?: SortKey;
  archived?: boolean;
  limit?: number;
  offset?: number;
}

export interface LibraryQueryResult {
  resources: LibraryResource[];
  total: number;
  hasMore: boolean;
}

export interface SmartCollection {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  accent: string;
  resources: LibraryResource[];
}

export interface LibraryOverview {
  collections: SmartCollection[];
  all: LibraryResource[];
  total: number;
  filters: {
    subjects: { id: string; name: string; count: number }[];
    types: { type: ResourceType; count: number }[];
    tags: { tag: string; count: number }[];
  };
  recommendations: LibraryResource[];
}

/** A single resource page payload (resource + related + progress). */
export interface ResourcePageData {
  resource: LibraryResource;
  related: LibraryResource[];
  recommendations: LibraryResource[];
  shareUrl: string;
}

export const RESOURCE_TYPE_META: Record<
  ResourceType,
  { label: string; icon: string; tint: string }
> = {
  pdf: { label: "PDF", icon: "FileText", tint: "bg-rose-500/10 text-rose-500" },
  ppt: { label: "Slides", icon: "Presentation", tint: "bg-orange-500/10 text-orange-500" },
  docx: { label: "Document", icon: "FileText", tint: "bg-sky-500/10 text-sky-500" },
  txt: { label: "Text", icon: "AlignLeft", tint: "bg-slate-500/10 text-slate-500" },
  image: { label: "Image", icon: "Image", tint: "bg-emerald-500/10 text-emerald-500" },
  video: { label: "Video", icon: "Video", tint: "bg-violet-500/10 text-violet-500" },
  audio: { label: "Audio", icon: "Music", tint: "bg-fuchsia-500/10 text-fuchsia-500" },
  link: { label: "Link", icon: "Link2", tint: "bg-blue-500/10 text-blue-500" },
  github: { label: "GitHub", icon: "Github", tint: "bg-neutral-500/10 text-neutral-700 dark:text-neutral-300" },
  drive: { label: "Drive", icon: "HardDrive", tint: "bg-amber-500/10 text-amber-500" },
  youtube: { label: "YouTube", icon: "Youtube", tint: "bg-red-500/10 text-red-500" },
  zip: { label: "Archive", icon: "FolderArchive", tint: "bg-teal-500/10 text-teal-500" },
  code: { label: "Code", icon: "Code2", tint: "bg-cyan-500/10 text-cyan-500" },
};

export const BOOKMARK_KIND_META: Record<BookmarkKind, { label: string; icon: string }> = {
  bookmark: { label: "Bookmark", icon: "Bookmark" },
  favorite: { label: "Favorite", icon: "Heart" },
  pin: { label: "Pin", icon: "Pin" },
  complete: { label: "Complete", icon: "CheckCircle2" },
  archive: { label: "Archive", icon: "Archive" },
};
