import "server-only";

import { createClient } from "@/lib/supabase/server";
import { queryResources, getRelatedResources } from "@/lib/library/resources";
import type {
  LibraryOverview,
  LibraryResource,
  ResourceType,
  SmartCollection,
} from "@/lib/library/types";

// ============================================================================
// Smart Vault overview — builds the Netflix-style collection rails for the
// vault landing page. Everything is computed from real activity, never
// hardcoded.
// ============================================================================

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function pick<T>(arr: T[], n: number): T[] {
  return arr.slice(0, n);
}

export async function buildLibraryOverview(
  userId: string,
  profileEducationLevel: string | null
): Promise<LibraryOverview> {
  const supabase = await createClient();

  // Parallel: recent, popular, pinned/bookmarked, in-progress, recently-opened, shared, own
  const [recentRes, popularRes, pinnedRes, bookmarkedRes, inProgressRes, recentlyOpenedRes, sharedRes, ownRes] =
    await Promise.all([
      queryResources(userId, { scope: "own", sort: "recent", limit: 10 }),
      queryResources(userId, { scope: "own", sort: "popular", limit: 10 }),
      supabase
        .from("resources")
        .select(
          `*, subjects!left(id, name), topics!left(id, name), subtopics!left(id, name), resource_tags!left(tag), resource_bookmarks!left(kind), resource_history!left(completion_percentage, last_opened_at)`
        )
        .eq("owner_id", userId)
        .eq("is_pinned", true)
        .is("deleted_at", null)
        .eq("is_archived", false)
        .order("updated_at", { ascending: false })
        .limit(10),
      supabase
        .from("resource_bookmarks")
        .select(
          `resources!inner(*, subjects!left(id, name), topics!left(id, name), subtopics!left(id, name), resource_tags!left(tag), resource_bookmarks!left(kind), resource_history!left(completion_percentage, last_opened_at))`
        )
        .eq("user_id", userId)
        .eq("kind", "bookmark")
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("resource_history")
        .select(
          `resources!inner(*, subjects!left(id, name), topics!left(id, name), subtopics!left(id, name), resource_tags!left(tag), resource_bookmarks!left(kind), resource_history!left(completion_percentage, last_opened_at))`
        )
        .eq("user_id", userId)
        .gt("completion_percentage", 0)
        .lt("completion_percentage", 100)
        .order("last_opened_at", { ascending: false })
        .limit(10),
      supabase
        .from("resource_history")
        .select(
          `resources!inner(*, subjects!left(id, name), topics!left(id, name), subtopics!left(id, name), resource_tags!left(tag), resource_bookmarks!left(kind), resource_history!left(completion_percentage, last_opened_at))`
        )
        .eq("user_id", userId)
        .order("last_opened_at", { ascending: false })
        .limit(10),
      queryResources(userId, { scope: "shared", sort: "recent", limit: 10 }),
      queryResources(userId, { scope: "own", sort: "recent", limit: 50 }),
    ]);

  const toLibrary = (rows: unknown[]): LibraryResource[] =>
    rows
      .map((r) => {
        const row = r as Record<string, unknown>;
        const inner = (row.resources ?? row) as Record<string, unknown>;
        // resource_history may come back as a single object (to-one) or an
        // array depending on PostgREST relationship detection — accept both.
        const history = Array.isArray(inner.resource_history)
          ? (inner.resource_history as { completion_percentage?: number; last_opened_at?: string }[])[0]
          : (inner.resource_history as { completion_percentage?: number; last_opened_at?: string } | null | undefined);
        return {
          ...inner,
          subject_name: inner.subjects ? (inner.subjects as { name?: string }).name ?? null : null,
          topic_name: inner.topics ? (inner.topics as { name?: string }).name ?? null : null,
          subtopic_name: inner.subtopics ? (inner.subtopics as { name?: string }).name ?? null : null,
          tags: Array.isArray(inner.resource_tags)
            ? (inner.resource_tags as { tag: string }[]).map((t) => t.tag)
            : [],
          bookmarks: Array.isArray(inner.resource_bookmarks)
            ? (inner.resource_bookmarks as { kind: string }[]).map((b) => b.kind)
            : [],
          my_progress: history?.completion_percentage ?? null,
          last_opened_at: history?.last_opened_at ?? null,
          is_owner: inner.owner_id === userId,
          keywords: Array.isArray(inner.keywords) ? inner.keywords : [],
        } as unknown as LibraryResource;
      })
      .filter(Boolean);

  const recent = recentRes.resources;
  const popular = popularRes.resources;
  const pinned = toLibrary(pinnedRes.data ?? []);
  const bookmarked = toLibrary(bookmarkedRes.data ?? []);
  const inProgress = toLibrary(inProgressRes.data ?? []);
  const shared = sharedRes.resources;
  const own = ownRes.resources;

  // Recently added = newest uploads (excluding duplicates already shown)
  const seen = new Set<string>();
  const recentlyAdded = recent.filter((r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });

  // Trending = high views this week (popular + recency blend)
  const weekAgo = daysAgo(7);
  const trending = [...popular, ...recent]
    .filter((r) => {
      if (seen.has(r.id)) return false;
      // only resources touched within the last week
      const touched = r.last_opened_at ?? r.created_at;
      if (!touched || touched < weekAgo) return false;
      seen.add(r.id);
      return true;
    })
    .slice(0, 10);

  // Continue reading = in-progress items, most recently opened first
  const continueReading = inProgress.filter((r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });

  // Recently opened = any history rows, most recent first
  const recentlyOpened = toLibrary(recentlyOpenedRes.data ?? []).filter((r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });

  const collections: SmartCollection[] = [];

  if (recentlyOpened.length > 0) {
    collections.push({
      id: "recently-opened",
      title: "Recently Opened",
      subtitle: "Pick up right where you stopped",
      icon: "Clock",
      accent: "from-indigo-500 to-blue-600",
      resources: pick(recentlyOpened, 10),
    });
  }
  if (pinned.length > 0) {
    collections.push({
      id: "pinned",
      title: "Pinned",
      subtitle: "Your most important resources",
      icon: "Pin",
      accent: "from-amber-500 to-orange-600",
      resources: pick(pinned, 10),
    });
  }
  if (recentlyAdded.length > 0) {
    collections.push({
      id: "recent",
      title: "Recently Added",
      subtitle: "Fresh uploads & links",
      icon: "Clock",
      accent: "from-sky-500 to-blue-600",
      resources: pick(recentlyAdded, 10),
    });
  }
  if (continueReading.length > 0) {
    collections.push({
      id: "continue",
      title: "Continue Reading",
      subtitle: "Pick up where you left off",
      icon: "BookOpen",
      accent: "from-violet-500 to-purple-600",
      resources: pick(continueReading, 10),
    });
  }
  if (bookmarked.length > 0) {
    collections.push({
      id: "bookmarked",
      title: "Bookmarked",
      subtitle: "Saved for later",
      icon: "Bookmark",
      accent: "from-emerald-500 to-teal-600",
      resources: pick(bookmarked, 10),
    });
  }
  if (trending.length > 0) {
    collections.push({
      id: "trending",
      title: "Trending",
      subtitle: "Popular this week",
      icon: "TrendingUp",
      accent: "from-rose-500 to-pink-600",
      resources: pick(trending, 10),
    });
  }
  if (shared.length > 0) {
    collections.push({
      id: "shared",
      title: "Shared With You",
      subtitle: "Public resources from the community",
      icon: "Users",
      accent: "from-indigo-500 to-blue-600",
      resources: pick(shared, 10),
    });
  }
  if (popular.length > 0) {
    collections.push({
      id: "popular",
      title: "Most Viewed",
      subtitle: "By your study history",
      icon: "Eye",
      accent: "from-fuchsia-500 to-purple-600",
      resources: pick(popular, 10),
    });
  }

  // Filter chips — derived from the user's own resources
  const subjectCounts = new Map<string, { id: string; name: string; count: number }>();
  const typeCounts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  for (const r of own) {
    if (r.subject_id && r.subject_name) {
      const cur = subjectCounts.get(r.subject_name) ?? {
        id: r.subject_id,
        name: r.subject_name,
        count: 0,
      };
      cur.count += 1;
      subjectCounts.set(r.subject_name, cur);
    }
    typeCounts.set(r.resource_type, (typeCounts.get(r.resource_type) ?? 0) + 1);
    for (const t of r.tags) {
      tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
    }
  }

  // AI-style "Recommended for you": pick by profile + in-progress + recent
  const recommendations = buildRecommendations(own, {
    educationLevel: profileEducationLevel,
    inProgressIds: new Set(inProgress.map((r) => r.id)),
    recentIds: new Set(recent.map((r) => r.id)),
  });

  // Persist the top recommendations so the resource_recommendations table
  // stays warm for future surfaces (dismissal, home widgets, etc.).
  await persistRecommendations(userId, recommendations).catch(() => {});

  // "Exam week" collection: completed-type / exam resources
  const examWeek = own.filter(
    (r) => r.bookmarks.includes("complete") || (r.ai_metadata as { isExamResource?: boolean } | null)?.isExamResource === true
  );
  if (examWeek.length > 0) {
    collections.push({
      id: "exam-week",
      title: "Exam Week",
      subtitle: "PYQs, formulas & mock resources",
      icon: "Trophy",
      accent: "from-amber-500 to-yellow-600",
      resources: pick(examWeek, 10),
    });
  }

  return {
    collections,
    all: own,
    total: ownRes.total,
    filters: {
      subjects: [...subjectCounts.values()].sort((a, b) => b.count - a.count),
      types: [...typeCounts.entries()]
        .map(([type, count]) => ({
          type: type as ResourceType,
          count,
        }))
        .sort((a, b) => b.count - a.count),
      tags: [...tagCounts.entries()]
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 12),
    },
    recommendations,
  };
}

function buildRecommendations(
  own: LibraryResource[],
  opts: { educationLevel: string | null; inProgressIds: Set<string>; recentIds: Set<string> }
): LibraryResource[] {
  if (own.length === 0) return [];

  const scored = own.map((r) => {
    let score = 0;
    if (opts.educationLevel && r.education_level === opts.educationLevel) score += 3;
    if (opts.inProgressIds.has(r.id)) score += 4; // keep going
    if (opts.recentIds.has(r.id)) score += 1;
    score += Math.min(3, Math.floor(r.view_count / 10));
    if (r.ai_status === "done") score += 1; // analyzed > pending
    return { r, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((s) => s.r);
}

/** Fetch related resources for a resource page. */
export async function getRelatedForResource(
  userId: string,
  resource: LibraryResource
): Promise<LibraryResource[]> {
  return getRelatedResources(userId, resource, 6);
}

/** Upsert the user's current top recommendations into the DB. */
async function persistRecommendations(
  userId: string,
  recommendations: LibraryResource[]
): Promise<void> {
  if (recommendations.length === 0) return;
  const supabase = await createClient();

  const rows = recommendations.map((r, i) => ({
    user_id: userId,
    resource_id: r.id,
    score: Math.max(0, 100 - i * 10),
    reason:
      r.my_progress != null && r.my_progress > 0
        ? "Continue where you left off"
        : r.education_level
          ? "Matches your study profile"
          : "Popular in your library",
    source: "engine",
  }));

  await supabase.from("resource_recommendations").upsert(rows, {
    onConflict: "user_id,resource_id",
  });
}
