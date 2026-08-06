import { PapersHub } from "@/components/papers/papers-hub";
import { createClient } from "@/lib/supabase/server";
import { purgeTrash } from "./actions";
import type { PreviousPaper } from "@/lib/supabase/types";
import type { SavedPaper } from "@/types/papers";

export const dynamic = "force-dynamic";

export default async function PapersPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Remove anything that has been in the Trash for more than 7 days.
  await purgeTrash();

  // Private folders: only the current user's own uploads (not trashed).
  const { data: papers } = (await supabase
    .from("previous_papers")
    .select("*")
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })) as {
    data: PreviousPaper[] | null;
    error: unknown;
  };

  const { data: savedPapers } = (await supabase
    .from("generated_papers")
    .select("*")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })) as {
    data: SavedPaper[] | null;
    error: unknown;
  };

  const { data: trashPapers } = (await supabase
    .from("previous_papers")
    .select("*")
    .eq("owner_id", user.id)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false })) as {
    data: PreviousPaper[] | null;
    error: unknown;
  };

  const { data: trashSaved } = (await supabase
    .from("generated_papers")
    .select("*")
    .eq("user_id", user.id)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false })) as {
    data: SavedPaper[] | null;
    error: unknown;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Previous Papers</h1>
        <p className="mt-2 text-muted-foreground">
          Your private subject folders. Upload previous-year papers, then
          generate a practice test from them or a full exam.
        </p>
      </div>

      <PapersHub
        papers={papers ?? []}
        savedPapers={savedPapers ?? []}
        trashPapers={trashPapers ?? []}
        trashSaved={trashSaved ?? []}
      />
    </div>
  );
}
