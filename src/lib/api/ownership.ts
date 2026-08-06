import "server-only";

import type { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";

import { notFound, upstreamFailure } from "./errors";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

interface AssertOwnerOptions {
  supabase: SupabaseClient;
  /** Table to read from. */
  table: string;
  /** Primary key of the row being accessed. */
  id: string;
  /** The authenticated user, from the route context. */
  userId: string;
  /**
   * Ownership column. Most tables use `user_id`; the original three
   * (`documents`, `previous_papers`) use `owner_id`.
   */
  ownerColumn?: string;
  /** Columns to select. Narrow this where the caller doesn't need the row. */
  select?: string;
}

/**
 * Loads a row only if it belongs to the caller, throwing `not_found` otherwise.
 *
 * RLS already scopes these queries, so this is defence in depth — but it is the
 * layer that stays correct if a policy is ever mis-written, and it makes the
 * ownership requirement visible at the call site instead of implied.
 *
 * Missing and not-owned both raise 404 so ids cannot be enumerated by
 * distinguishing 403 from 404.
 */
export async function assertOwner<T>(options: AssertOwnerOptions): Promise<T> {
  const {
    supabase,
    table,
    id,
    userId,
    ownerColumn = "user_id",
    select = "*",
  } = options;

  const { data, error } = await supabase
    .from(table)
    .select(select)
    .eq("id", id)
    .eq(ownerColumn, userId)
    .maybeSingle();

  if (error) {
    logError(`assertOwner:${table}`, error);
    throw upstreamFailure("Failed to load resource");
  }

  if (!data) throw notFound();

  return data as T;
}

/** `documents` is owned via `owner_id`, not `user_id`. */
export function assertDocumentOwner<T>(
  supabase: SupabaseClient,
  documentId: string,
  userId: string,
  select = "*"
): Promise<T> {
  return assertOwner<T>({
    supabase,
    table: "documents",
    id: documentId,
    userId,
    ownerColumn: "owner_id",
    select,
  });
}
