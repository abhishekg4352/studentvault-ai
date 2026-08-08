import "server-only";

import { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";
import { UPLOAD_ERROR_CODES, type UploadErrorCode } from "@/lib/upload/error-codes";
import type { Resource } from "@/lib/supabase/types";
import {
  normalizeResourceType,
  resourceTypeFromFile,
  detectLink,
  type DetectedLink,
} from "@/lib/library/links";
import type {
  BookmarkKind,
  LibraryFilters,
  LibraryQueryResult,
  LibraryResource,
  ShareScope,
} from "@/lib/library/types";

/**
 * Logs the real cause of a failed resource write.
 *
 * These functions return `Resource | null`, which tells the caller *that* the
 * write failed but not *why* — the PostgrestError carries the Postgres code,
 * message, details and hint, and discarding it makes the failure
 * undiagnosable from logs alone. That is what happened with
 * `[upload:resource] createFileResource returned null`: the message named the
 * symptom and destroyed the evidence.
 *
 * `code` is the most useful field:
 *   42P01 undefined_table        — the migration was never applied
 *   42703 undefined_column       — schema drift
 *   23502 not_null_violation
 *   23503 foreign_key_violation  — e.g. no matching profiles row
 *   23514 check_violation
 *   42501 insufficient_privilege — RLS rejected the write
 *   PGRST116                     — insert succeeded but the row was not
 *                                  returned, i.e. the SELECT policy hid it
 */
function logResourceWriteFailure(
  context: string,
  code: UploadErrorCode,
  error: { message?: string; code?: string; details?: string; hint?: string } | null,
  meta: Record<string, unknown>
): void {
  logError(context, error ?? new Error("no row returned and no error reported"), {
    code,
    postgresCode: error?.code ?? null,
    details: error?.details ?? null,
    hint: error?.hint ?? null,
    ...meta,
  });
}

// ============================================================================
// Smart Vault resource domain — searchable, taggable, analyzable resources.
// ============================================================================

export const VAULT_BUCKET = "vault";

/** Raw row returned by PostgREST with nested join objects. */
interface ResourceRow extends Resource {
  subjects?: { id: string; name: string } | null;
  topics?: { id: string; name: string } | null;
  subtopics?: { id: string; name: string } | null;
  resource_tags?: { tag: string }[] | null;
  resource_bookmarks?: { kind: string }[] | null;
  resource_history?:
    | { completion_percentage: number; last_opened_at: string }
    | { completion_percentage: number; last_opened_at: string }[]
    | null;
}

function rowToLibraryResource(row: ResourceRow, userId: string): LibraryResource {
  const bookmarks = Array.isArray(row.resource_bookmarks)
    ? (row.resource_bookmarks
        .map((b) => b.kind)
        .filter((b): b is BookmarkKind =>
          ["bookmark", "favorite", "pin", "complete", "archive"].includes(b)
        ) as BookmarkKind[])
    : [];

  // resource_history may be an object (to-one) or array — accept both.
  const history = Array.isArray(row.resource_history)
    ? row.resource_history[0]
    : row.resource_history;

  return {
    ...row,
    subject_name: row.subjects?.name ?? null,
    topic_name: row.topics?.name ?? null,
    subtopic_name: row.subtopics?.name ?? null,
    tags: row.resource_tags?.map((t) => t.tag) ?? [],
    bookmarks,
    my_progress:
      typeof history?.completion_percentage === "number"
        ? history.completion_percentage
        : null,
    last_opened_at: history?.last_opened_at ?? null,
    is_owner: row.owner_id === userId,
    keywords: row.keywords ?? [],
  };
}

// ---------------------------------------------------------------------------
// Taxonomy helpers
// ---------------------------------------------------------------------------

export async function findOrCreateSubject(input: {
  educationLevel: string;
  name: string;
  icon?: string;
  color?: string;
}): Promise<string | null> {
  const supabase = await createClient();
  const name = input.name.trim();
  if (!name) return null;

  const { data: existing } = await supabase
    .from("subjects")
    .select("id")
    .eq("education_level", input.educationLevel)
    .eq("name", name)
    .maybeSingle<{ id: string }>();
  if (existing) return existing.id;

  try {
    const { data: created } = await supabase
      .from("subjects")
      .insert({
        education_level: input.educationLevel,
        name,
        icon: input.icon ?? "BookOpen",
        color: input.color ?? "sky",
      })
      .select("id")
      .single<{ id: string }>();

    if (created) return created.id;
  } catch {
    // Unique violation or race — fall through to re-fetch.
  }

  // Race: another insert won — fetch again.
  const { data: re } = await supabase
    .from("subjects")
    .select("id")
    .eq("education_level", input.educationLevel)
    .eq("name", name)
    .maybeSingle<{ id: string }>();
  return re?.id ?? null;
}

export async function findOrCreateTopic(subjectId: string, name: string): Promise<string | null> {
  if (!name?.trim()) return null;
  const supabase = await createClient();
  const trimmed = name.trim();

  const { data: existing } = await supabase
    .from("topics")
    .select("id")
    .eq("subject_id", subjectId)
    .eq("name", trimmed)
    .maybeSingle<{ id: string }>();
  if (existing) return existing.id;

  try {
    const { data: created } = await supabase
      .from("topics")
      .insert({ subject_id: subjectId, name: trimmed })
      .select("id")
      .single<{ id: string }>();
    if (created) return created.id;
  } catch {
    // Unique violation or race — fall through to re-fetch.
  }
  const { data: re } = await supabase
    .from("topics")
    .select("id")
    .eq("subject_id", subjectId)
    .eq("name", trimmed)
    .maybeSingle<{ id: string }>();
  return re?.id ?? null;
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

export interface CreateFileResourceInput {
  ownerId: string;
  title: string;
  description?: string | null;
  documentId?: string | null;
  storagePath?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  fileName: string;
  course?: string | null;
}

export async function createFileResource(input: CreateFileResourceInput): Promise<Resource | null> {
  const supabase = await createClient();
  const resourceType = resourceTypeFromFile(input.fileName, input.mimeType ?? null);

  const { data, error } = await supabase
    .from("resources")
    .insert({
      owner_id: input.ownerId,
      document_id: input.documentId ?? null,
      resource_type: resourceType,
      title: input.title || input.fileName || "Untitled resource",
      description: input.description ?? null,
      storage_path: input.storagePath ?? null,
      mime_type: input.mimeType ?? null,
      size_bytes: input.sizeBytes ?? null,
      ai_status: "pending",
    })
    .select("*")
    .single<Resource>();

  if (error || !data) {
    logResourceWriteFailure(
      "library:createFileResource",
      UPLOAD_ERROR_CODES.RESOURCE_INSERT_FAILED,
      error,
      {
        ownerId: input.ownerId,
        documentId: input.documentId ?? null,
        resourceType,
        hasStoragePath: !!input.storagePath,
      }
    );
    return null;
  }
  return data;
}

export interface CreateLinkResourceInput {
  ownerId: string;
  url: string;
  title?: string | null;
  description?: string | null;
}

export async function createLinkResource(input: CreateLinkResourceInput): Promise<Resource | null> {
  const supabase = await createClient();
  const detected: DetectedLink = detectLink(input.url);
  const resourceType = normalizeResourceType(detected.resourceType);

  const { data, error } = await supabase
    .from("resources")
    .insert({
      owner_id: input.ownerId,
      resource_type: resourceType,
      title: input.title?.trim() || detected.title || input.url,
      description: input.description ?? null,
      url: input.url.trim(),
      source_name: detected.sourceName,
      ai_status: "pending",
    })
    .select("*")
    .single<Resource>();

  if (error || !data) {
    logResourceWriteFailure(
      "library:createLinkResource",
      UPLOAD_ERROR_CODES.RESOURCE_INSERT_FAILED,
      error,
      {
        ownerId: input.ownerId,
        resourceType,
      }
    );
    return null;
  }
  return data;
}

// ---------------------------------------------------------------------------
// Query / search
// ---------------------------------------------------------------------------

export async function queryResources(
  userId: string,
  filters: LibraryFilters = {}
): Promise<LibraryQueryResult> {
  const supabase = await createClient();
  const limit = Math.min(50, Math.max(1, filters.limit ?? 24));
  const offset = Math.max(0, filters.offset ?? 0);
  const includeArchived = filters.archived === true;
  const scope = filters.scope ?? "own";

  let query = supabase
    .from("resources")
    .select(
      `
      *,
      subjects!left(id, name),
      topics!left(id, name),
      subtopics!left(id, name),
      resource_tags!left(tag),
      resource_bookmarks!left(kind),
      resource_history!left(completion_percentage, last_opened_at)
    `,
      { count: "exact" }
    );

  if (scope === "own") {
    query = query.eq("owner_id", userId);
  } else if (scope === "shared") {
    query = query
      .neq("owner_id", userId)
      .in("share_scope", ["public", "class", "university", "friends"]);
  }

  query = query.is("deleted_at", null);
  if (!includeArchived) query = query.eq("is_archived", false);

  if (filters.query?.trim()) {
    // Escape PostgREST special chars so user input can't break filter parsing.
    const q = filters.query.trim().replace(/[(),%.]/g, (c) => `\\${c}`);
    query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%,summary.ilike.%${q}%`);
  }
  if (filters.resourceTypes && filters.resourceTypes.length > 0) {
    query = query.in("resource_type", filters.resourceTypes);
  }
  if (filters.subjectId) {
    query = query.eq("subject_id", filters.subjectId);
  }
  if (filters.educationLevel) {
    query = query.eq("education_level", filters.educationLevel);
  }
  if (filters.difficulty) {
    query = query.eq("difficulty", filters.difficulty);
  }
  if (filters.tag) {
    query = query.eq("resource_tags.tag", filters.tag);
  }

  switch (filters.sort ?? "recent") {
    case "recent":
      query = query.order("created_at", { ascending: false });
      break;
    case "viewed":
      // last_opened_at lives on resource_history (to-one per user+resource).
      query = query.order("resource_history(last_opened_at)", {
        ascending: false,
        nullsFirst: false,
      });
      break;
    case "popular":
      query = query.order("view_count", { ascending: false });
      break;
    case "difficulty":
      query = query.order("difficulty", { ascending: true });
      break;
    case "reading":
      query = query.order("estimated_reading_minutes", { ascending: true });
      break;
    case "title":
      query = query.order("title", { ascending: true });
      break;
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error || !data) {
    return { resources: [], total: 0, hasMore: false };
  }

  const resources = (data as unknown as ResourceRow[]).map((row) =>
    rowToLibraryResource(row, userId)
  );

  return {
    resources,
    total: count ?? resources.length,
    hasMore: (count ?? resources.length) > offset + resources.length,
  };
}

export async function getLibraryResource(
  userId: string,
  resourceId: string
): Promise<LibraryResource | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("resources")
    .select(
      `
      *,
      subjects!left(id, name),
      topics!left(id, name),
      subtopics!left(id, name),
      resource_tags!left(tag),
      resource_bookmarks!left(kind),
      resource_history!left(completion_percentage, last_opened_at)
    `
    )
    .eq("id", resourceId)
    .maybeSingle();

  if (error || !data) return null;

  const row = data as unknown as ResourceRow;
  // Only allow access to own or shared resources
  if (row.owner_id !== userId && !["public", "class", "university", "friends"].includes(row.share_scope)) {
    return null;
  }

  return rowToLibraryResource(row, userId);
}

// ---------------------------------------------------------------------------
// Update / delete
// ---------------------------------------------------------------------------

export interface UpdateResourceInput {
  title?: string;
  description?: string | null;
  shareScope?: ShareScope;
  difficulty?: string | null;
  isPinned?: boolean;
  isArchived?: boolean;
  isCompleted?: boolean;
  subjectId?: string | null;
  topicId?: string | null;
  subtopicId?: string | null;
  educationLevel?: string | null;
  branch?: string | null;
  semester?: string | null;
  board?: string | null;
  language?: string | null;
  keywords?: string[];
  estimatedReadingMinutes?: number | null;
  summary?: string | null;
  importantTopics?: unknown;
}

export async function updateResource(
  userId: string,
  resourceId: string,
  input: UpdateResourceInput
): Promise<boolean> {
  const supabase = await createClient();
  const patch: Record<string, unknown> = {};

  if (input.title !== undefined) patch.title = input.title;
  if (input.description !== undefined) patch.description = input.description;
  if (input.shareScope !== undefined) patch.share_scope = input.shareScope;
  if (input.difficulty !== undefined) patch.difficulty = input.difficulty;
  if (input.isPinned !== undefined) patch.is_pinned = input.isPinned;
  if (input.isArchived !== undefined) patch.is_archived = input.isArchived;
  if (input.isCompleted !== undefined) patch.is_completed = input.isCompleted;
  if (input.subjectId !== undefined) patch.subject_id = input.subjectId;
  if (input.topicId !== undefined) patch.topic_id = input.topicId;
  if (input.subtopicId !== undefined) patch.subtopic_id = input.subtopicId;
  if (input.educationLevel !== undefined) patch.education_level = input.educationLevel;
  if (input.branch !== undefined) patch.branch = input.branch;
  if (input.semester !== undefined) patch.semester = input.semester;
  if (input.board !== undefined) patch.board = input.board;
  if (input.language !== undefined) patch.language = input.language;
  if (input.keywords !== undefined) patch.keywords = input.keywords;
  if (input.estimatedReadingMinutes !== undefined) {
    patch.estimated_reading_minutes = input.estimatedReadingMinutes;
  }
  if (input.summary !== undefined) patch.summary = input.summary;
  if (input.importantTopics !== undefined) patch.important_topics = input.importantTopics as never;

  if (Object.keys(patch).length === 0) return true;

  const { error } = await supabase
    .from("resources")
    .update(patch)
    .eq("id", resourceId)
    .eq("owner_id", userId);

  return !error;
}

export async function deleteResource(userId: string, resourceId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("resources")
    .delete()
    .eq("id", resourceId)
    .eq("owner_id", userId);
  return !error;
}

// ---------------------------------------------------------------------------
// Related resources (same subject/topic or shared tags)
// ---------------------------------------------------------------------------

export async function getRelatedResources(
  userId: string,
  resource: LibraryResource,
  limit = 6
): Promise<LibraryResource[]> {
  const supabase = await createClient();

  const filters: string[] = [];
  if (resource.subject_id) filters.push(`subject_id.eq.${resource.subject_id}`);
  if (resource.topic_id) filters.push(`topic_id.eq.${resource.topic_id}`);

  if (filters.length === 0) {
    // Fall back to same-type recent resources
    filters.push(`resource_type.eq.${resource.resource_type}`);
  }

  const orFilter = filters.join(",");

  const { data } = await supabase
    .from("resources")
    .select(
      `
      *,
      subjects!left(id, name),
      topics!left(id, name),
      subtopics!left(id, name),
      resource_tags!left(tag),
      resource_bookmarks!left(kind),
      resource_history!left(completion_percentage, last_opened_at)
    `
    )
    .or(orFilter)
    .neq("id", resource.id)
    .is("deleted_at", null)
    .eq("is_archived", false)
    .order("view_count", { ascending: false })
    .limit(limit);

  if (!data) return [];
  return (data as unknown as ResourceRow[]).map((row) => rowToLibraryResource(row, userId));
}
