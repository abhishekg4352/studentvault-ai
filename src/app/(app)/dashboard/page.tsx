import Link from "next/link";
import {
  Calculator,
  CalendarCheck,
  FileStack,
  Upload,
  Calendar,
} from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { StudyStreaks } from "@/components/shared/StudyStreaks";
import { TodayFocusCard } from "@/components/dashboard/TodayFocusCard";
import { ContinueStudyingCard } from "@/components/dashboard/ContinueStudyingCard";
import { WeakTopicsCard } from "@/components/dashboard/WeakTopicsCard";
import { StudyTasksCard } from "@/components/dashboard/StudyTasksCard";
import { AttendanceStatusCard } from "@/components/dashboard/AttendanceStatusCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { PomodoroWidget } from "@/components/shared/PomodoroWidget";
import { StudentLifeGuide } from "@/components/dashboard/StudentLifeGuide";
import { getDashboardData } from "@/lib/dashboard/data";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const dashboardData = await getDashboardData();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user!.id)
    .single<{ full_name: string | null }>();

  const firstName = profile?.full_name?.split(" ")[0] ?? "there";

  const quickActions = [
    {
      title: "Upload to Vault",
      description: "Add notes, PDFs, and study materials",
      href: "/vault",
      icon: Upload,
    },
    {
      title: "Share a Paper",
      description: "Upload past exam papers for others",
      href: "/papers",
      icon: FileStack,
    },
    {
      title: "Tasks",
      description: "Track assignments and deadlines",
      href: "/tasks",
      icon: Calendar,
    },
    {
      title: "Check Attendance",
      description: "See how many classes you can miss",
      href: "/tools/attendance",
      icon: CalendarCheck,
    },
    {
      title: "Calculate GPA",
      description: "Track your semester performance",
      href: "/tools/gpa",
      icon: Calculator,
    },
  ];

  // Empty state when no data
  if (!dashboardData.hasData) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {firstName}
            <span className="ml-1.5 inline-block animate-wave">👋</span>
          </h1>
          <p className="text-muted-foreground">
            Let&apos;s set up your study workspace
          </p>
        </div>

        <StudentLifeGuide />

        <EmptyState
          icon="BookOpen"
          title="No study materials yet"
          description="Upload your first document to get started with AI-powered study tools, quizzes, and personalized tutoring."
          actionLabel="Upload Document"
          actionHref="/upload"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => (
            <Link key={action.href} href={action.href}>
              <Card className="group transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                <CardHeader className="flex flex-row items-start gap-4">
                  <div className="rounded-lg bg-primary/10 p-2.5 transition-transform duration-300 group-hover:scale-110">
                    <action.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{action.title}</CardTitle>
                    <CardDescription>{action.description}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {firstName}
          <span className="ml-1.5 inline-block animate-wave">👋</span>
        </h1>
        <p className="text-muted-foreground">
          Here&apos;s what you should focus on today
        </p>
      </div>

      <StudentLifeGuide />

      {/* Main Dashboard Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Focus & Continue */}
        <div className="space-y-6 lg:col-span-2">
          <TodayFocusCard items={dashboardData.focusItems} />
          <ContinueStudyingCard documents={dashboardData.documents} />
        </div>

        {/* Right Column - Streaks & Tasks */}
        <div className="space-y-6 lg:col-span-1">
          <StudyStreaks />
          <StudyTasksCard tasks={dashboardData.studyTasks} />
          <PomodoroWidget />
        </div>
      </div>

      {/* Bottom Row - Weak Topics & Attendance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <WeakTopicsCard topics={dashboardData.weakTopics} />
        {dashboardData.attendance && (
          <AttendanceStatusCard data={dashboardData.attendance} />
        )}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-xl font-semibold">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {quickActions.map((action) => (
            <Link key={action.href} href={action.href}>
              <Card className="group transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                <CardHeader className="flex flex-row items-start gap-3">
                  <div className="rounded-lg bg-primary/10 p-2 transition-transform duration-300 group-hover:scale-110">
                    <action.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-sm">{action.title}</CardTitle>
                    <CardDescription className="text-xs">{action.description}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
