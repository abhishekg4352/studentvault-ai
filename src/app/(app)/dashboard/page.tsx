import { redirect } from "next/navigation";
import { DashboardDefinitionView } from "@/components/dashboard/definition-view";
import { getStudentProfile } from "@/lib/profile/actions";
import { getDashboardDefinition } from "@/lib/dashboard/engine";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  // First-time users are taken through onboarding before the dashboard.
  const studentProfile = await getStudentProfile();
  if (!studentProfile?.onboarding_completed) {
    redirect("/onboarding");
  }

  // The engine fetches the student profile, determines the dashboard type,
  // provisions subjects & settings, loads widgets, recommendations, subjects
  // and resources — then returns a fully serializable definition.
  const definition = await getDashboardDefinition();

  return <DashboardDefinitionView definition={definition} />;
}
