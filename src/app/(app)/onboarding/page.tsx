import { redirect } from "next/navigation";
import { getStudentProfile } from "@/lib/profile/actions";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const profile = await getStudentProfile();

  // Already onboarded → send to the dashboard.
  if (profile?.onboarding_completed) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-2xl py-6">
      <OnboardingWizard existingProfile={profile} mode="onboarding" />
    </div>
  );
}
