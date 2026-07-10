import { PaperUploadForm } from "@/components/papers/paper-upload-form";
import { PapersHub } from "@/components/papers/papers-hub";
import { createClient } from "@/lib/supabase/server";
import type { PreviousPaper } from "@/lib/supabase/types";

export default async function PapersPage() {
  const supabase = await createClient();

  const { data: papers } = await supabase
    .from("previous_papers")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<PreviousPaper[]>();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Previous Papers Hub</h1>
        <p className="mt-2 text-muted-foreground">
          Browse, download, and share past exam papers by subject and course
        </p>
      </div>

      <PaperUploadForm />
      <PapersHub papers={papers ?? []} />
    </div>
  );
}
