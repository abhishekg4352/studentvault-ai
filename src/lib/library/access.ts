import "server-only";

import { notFound } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";

/**
 * Resource access rules.
 *
 * A resource is reachable when the caller owns it, or when its share scope
 * exposes it to them. This is a business rule rather than plumbing — it was
 * duplicated across the bookmark, progress and view routes, and a divergent
 * copy is how one endpoint quietly becomes more permissive than the others.
 */

/** Share scopes that make a resource visible beyond its owner. */
const SHARED_SCOPES = ["public", "class", "university", "friends"] as const;

export async function canAccessResource(
  userId: string,
  resourceId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("resources")
    .select("owner_id, share_scope")
    .eq("id", resourceId)
    .maybeSingle<{ owner_id: string; share_scope: string }>();

  if (!data) return false;

  return (
    data.owner_id === userId ||
    (SHARED_SCOPES as readonly string[]).includes(data.share_scope)
  );
}

/**
 * Throws 404 unless the resource is reachable.
 *
 * Missing and not-permitted deliberately collapse to the same response so
 * resource ids cannot be enumerated by comparing 403 against 404.
 */
export async function assertResourceAccess(
  userId: string,
  resourceId: string
): Promise<void> {
  if (!(await canAccessResource(userId, resourceId))) {
    throw notFound("Resource not found");
  }
}

/**
 * Throws 404 unless the caller owns the resource outright.
 *
 * Distinct from `assertResourceAccess`: a shared resource may be read,
 * bookmarked and progressed against, but only its owner may modify or delete
 * it.
 */
export async function assertResourceOwner(
  userId: string,
  resourceId: string
): Promise<void> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("resources")
    .select("owner_id")
    .eq("id", resourceId)
    .maybeSingle<{ owner_id: string }>();

  if (!data || data.owner_id !== userId) throw notFound("Resource not found");
}
