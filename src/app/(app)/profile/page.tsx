import { redirect } from "next/navigation";
import { getStudentProfile } from "@/lib/profile/actions";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await getStudentProfile();

  // No profile yet → complete onboarding first.
  if (!profile?.onboarding_completed) {
    redirect("/onboarding");
  }

  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Your education profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your dashboard, resources, and AI adapt to this. Update it whenever your journey
          changes — Class 10 this year, BTech the next.
        </p>
      </div>
      <OnboardingWizard existingProfile={profile} mode="settings" />
    </div>
  );
}
