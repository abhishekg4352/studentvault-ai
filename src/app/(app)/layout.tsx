import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app/app-sidebar";
import { createClient } from "@/lib/supabase/server";
import { getStudentProfile } from "@/lib/profile/actions";
import type { Profile } from "@/lib/supabase/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  const studentProfile = await getStudentProfile();

  return (
    <div className="min-h-screen bg-muted/20">
      <AppSidebar
        profile={profile}
        userEmail={user.email ?? ""}
        studentProfile={studentProfile}
      />
      <div className="lg:pl-64">
        <main className="min-h-screen pt-16 lg:pt-0">
          <div className="mx-auto max-w-6xl p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
