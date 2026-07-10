import Link from "next/link";
import {
  Calculator,
  CalendarCheck,
  FileStack,
  Plus,
  Upload,
  TrendingUp,
  BookOpen,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { StudyStreaks } from "@/components/shared/StudyStreaks";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user!.id)
    .single<{ full_name: string | null }>();

  const [{ count: docCount }, { count: paperCount }] = await Promise.all([
    supabase
      .from("documents")
      .select("*", { count: "exact", head: true })
      .eq("owner_id", user!.id),
    supabase
      .from("previous_papers")
      .select("*", { count: "exact", head: true })
      .eq("owner_id", user!.id),
  ]);

  const firstName = profile?.full_name?.split(" ")[0] ?? "there";

  const quickActions = [
    {
      title: "Upload to Vault",
      description: "Add notes, PDFs, and study materials",
      href: "/vault",
      icon: Upload,
      gradient: "from-blue-500/10 to-blue-600/5",
      iconBg: "bg-blue-100 dark:bg-blue-900/30",
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      title: "Share a Paper",
      description: "Upload past exam papers for others",
      href: "/papers",
      icon: FileStack,
      gradient: "from-purple-500/10 to-purple-600/5",
      iconBg: "bg-purple-100 dark:bg-purple-900/30",
      iconColor: "text-purple-600 dark:text-purple-400",
    },
    {
      title: "Check Attendance",
      description: "See how many classes you can miss",
      href: "/tools/attendance",
      icon: CalendarCheck,
      gradient: "from-green-500/10 to-green-600/5",
      iconBg: "bg-green-100 dark:bg-green-900/30",
      iconColor: "text-green-600 dark:text-green-400",
    },
    {
      title: "Calculate GPA",
      description: "Track your semester performance",
      href: "/tools/gpa",
      icon: Calculator,
      gradient: "from-orange-500/10 to-orange-600/5",
      iconBg: "bg-orange-100 dark:bg-orange-900/30",
      iconColor: "text-orange-600 dark:text-orange-400",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {firstName}
          <span className="ml-1.5 inline-block animate-wave">👋</span>
        </h1>
        <p className="text-muted-foreground">
          Here&apos;s an overview of your study workspace
        </p>
      </div>

      {/* Stats Grid + Study Streaks */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="border-l-4 border-l-blue-500 transition-shadow hover:shadow-md">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardDescription>Vault Documents</CardDescription>
                  <div className="rounded-full bg-blue-100 p-1.5 dark:bg-blue-900/30">
                    <BookOpen className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  </div>
                </div>
                <CardTitle className="text-3xl">{docCount ?? 0}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <TrendingUp className="h-3 w-3 text-green-500" />
                  <span>Your study materials</span>
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-purple-500 transition-shadow hover:shadow-md">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardDescription>Previous Papers</CardDescription>
                  <div className="rounded-full bg-purple-100 p-1.5 dark:bg-purple-900/30">
                    <FileStack className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                  </div>
                </div>
                <CardTitle className="text-3xl">{paperCount ?? 0}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <TrendingUp className="h-3 w-3 text-green-500" />
                  <span>Past exam papers shared</span>
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-amber-500 transition-shadow hover:shadow-md">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardDescription>Storage Used</CardDescription>
                  <div className="rounded-full bg-amber-100 p-1.5 dark:bg-amber-900/30">
                    <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  </div>
                </div>
                <CardTitle className="text-3xl">—</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-xs text-muted-foreground">Free tier: 100 MB</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-emerald-500 transition-shadow hover:shadow-md">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardDescription>AI Features</CardDescription>
                  <Badge variant="secondary" className="text-[10px]">
                    Active
                  </Badge>
                </div>
                <CardTitle className="text-lg">GROQ + Ollama</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Chat, Summarize &amp; Flashcards</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Study Streaks Widget */}
        <div className="lg:col-span-1">
          <StudyStreaks />
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-xl font-semibold">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => (
            <Link key={action.href} href={action.href}>
              <Card className={`group relative overflow-hidden border bg-gradient-to-br ${action.gradient} transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg`}>
                <CardHeader className="flex flex-row items-start gap-4">
                  <div className={`rounded-lg p-2.5 ${action.iconBg} transition-transform duration-300 group-hover:scale-110`}>
                    <action.icon className={`h-5 w-5 ${action.iconColor}`} />
                  </div>
                  <div>
                    <CardTitle className="text-base transition-colors duration-300 group-hover:text-primary">
                      {action.title}
                    </CardTitle>
                    <CardDescription>{action.description}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>


      {/* Get Started Section */}
      <Card className="border-dashed bg-gradient-to-br from-primary/5 to-primary/10 transition-all hover:shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Get Started</CardTitle>
          <CardDescription>Everything you need to begin your study journey</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Upload your first document to get started with AI-powered study tools.
          </p>
          <Button asChild className="mt-4">
            <Link href="/upload">
              <Plus className="mr-2 h-4 w-4" />
              Upload Document
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
