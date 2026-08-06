import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { buildLibraryOverview } from "@/lib/library/collections";
import { getStudentProfile } from "@/lib/profile/actions";
import { LibraryClient } from "@/components/library/library-client";
import { Skeleton } from "@/components/ui/skeleton";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Smart Vault | StudentVault",
  description: "Your intelligent resource library — organized, analyzed and recommended by AI.",
};

export const dynamic = "force-dynamic";

function LibrarySkeleton() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-24" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-40" />
        <div className="flex gap-4 overflow-hidden">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-56 w-60 shrink-0 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

async function LibraryServer() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const studentProfile = await getStudentProfile().catch(() => null);
  const educationLevel = studentProfile?.education_level ?? null;

  const overview = await buildLibraryOverview(user.id, educationLevel);

  return <LibraryClient overview={overview} />;
}

export default function VaultPage() {
  return (
    <div className="space-y-6">
      <Suspense fallback={<LibrarySkeleton />}>
        <LibraryServer />
      </Suspense>
    </div>
  );
}
