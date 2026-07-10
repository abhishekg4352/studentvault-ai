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
  Sparkles,
  ArrowRight,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { StudyStreaks } from "@/components/shared/StudyStreaks";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single<{ full_name: string | null }>();

  const [{ count: docCount }, { count: paperCount }] = await Promise.all([
    supabase
      .from("documents")
      .select("*", { count: "exact", head: true })
      .eq("owner_id", user.id),
    supabase
      .from("previous_papers")
      .select("*", { count: "exact", head: true })
      .eq("owner_id", user.id),
  ]);

  const firstName = profile?.full_name?.split(" ")[0] ?? "there";

  const quickActions = [
    {
      title: "Upload to Vault",
      description: "Add notes, PDFs, and study materials",
      href: "/upload",
      icon: Upload,
      gradient: "from-blue-500/10 via-blue-500/5 to-transparent",
      iconBg: "bg-blue-100 dark:bg-blue-500/20",
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      title: "Share a Paper",
      description: "Upload past exam papers for others",
      href: "/papers",
      icon: FileStack,
      gradient: "from-purple-500/10 via-purple-500/5 to-transparent",
      iconBg: "bg-purple-100 dark:bg-purple-500/20",
      iconColor: "text-purple-600 dark:text-purple-400",
    },
    {
      title: "Check Attendance",
      description: "See how many classes you can miss",
      href: "/tools/attendance",
      icon: CalendarCheck,
      gradient: "from-emerald-500/10 via-emerald-500/5 to-transparent",
      iconBg: "bg-emerald-100 dark:bg-emerald-500/20",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "Calculate GPA",
      description: "Track your semester performance",
      href: "/tools/gpa",
      icon: Calculator,
      gradient: "from-orange-500/10 via-orange-500/5 to-transparent",
      iconBg: "bg-orange-100 dark:bg-orange-500/20",
      iconColor: "text-orange-600 dark:text-orange-400",
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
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
            <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-blue-500/5 p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
              <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-500/5 blur-2xl group-hover:bg-blue-500/10 transition-all duration-500" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Vault Documents</p>
                  <div className="rounded-full bg-blue-100 p-2 dark:bg-blue-500/20">
                    <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </div>
                </div>
                <p className="mt-2 text-3xl font-bold tabular-nums">{docCount ?? 0}</p>
                <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                  <span>Your study materials</span>
                </div>
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-purple-500/5 p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
              <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-purple-500/5 blur-2xl group-hover:bg-purple-500/10 transition-all duration-500" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Previous Papers</p>
                  <div className="rounded-full bg-purple-100 p-2 dark:bg-purple-500/20">
                    <FileStack className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  </div>
                </div>
                <p className="mt-2 text-3xl font-bold tabular-nums">{paperCount ?? 0}</p>
                <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                  <span>Past exam papers shared</span>
                </div>
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-amber-500/5 p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
              <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-500/5 blur-2xl group-hover:bg-amber-500/10 transition-all duration-500" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Storage Used</p>
                  <div className="rounded-full bg-amber-100 p-2 dark:bg-amber-500/20">
                    <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  </div>
                </div>
                <p className="mt-2 text-3xl font-bold tabular-nums">—</p>
                <p className="mt-2 text-xs text-muted-foreground">Free tier: 100 MB</p>
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-emerald-500/5 p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
              <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-emerald-500/5 blur-2xl group-hover:bg-emerald-500/10 transition-all duration-500" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">AI Features</p>
                  <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
                    <Layers className="mr-1 h-3 w-3" />
                    Active
                  </Badge>
                </div>
                <p className="mt-2 text-xl font-bold">GROQ + Ollama</p>
                <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <Sparkles className="h-3 w-3 text-primary" />
                  <span>Chat, Summarize &amp; Flashcards</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Study Streaks Widget */}
        <div className="lg:col-span-1">
          <StudyStreaks />
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-xl font-semibold tracking-tight">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => (
            <Link key={action.href} href={action.href}>
              <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-background p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-300 group-hover:opacity-100", action.gradient)} />
                <div className="relative">
                  <div className={cn("mb-3 inline-flex rounded-lg p-2.5 transition-all duration-300 group-hover:scale-110 group-hover:shadow-sm", action.iconBg)}>
                    <action.icon className={cn("h-5 w-5", action.iconColor)} />
                  </div>
                  <h3 className="font-semibold transition-colors duration-300 group-hover:text-primary">
                    {action.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">{action.description}</p>
                </div>
                <div className="relative mt-3 flex items-center gap-1 text-xs font-medium text-primary opacity-0 transition-all duration-300 group-hover:opacity-100">
                  Get started <ArrowRight className="h-3 w-3" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>


      {/* Get Started Section */}
      <div className="group relative overflow-hidden rounded-xl border border-dashed border-primary/20 bg-gradient-to-br from-primary/[0.03] via-background to-primary/[0.02] p-6 transition-all duration-300 hover:shadow-md hover:border-primary/30 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-primary/5 blur-2xl" />
        <div className="relative">
          <h3 className="text-lg font-semibold">Get Started</h3>
          <p className="mt-1 text-sm text-muted-foreground max-w-lg">
            Everything you need to begin your study journey. Upload your first document to get started with AI-powered study tools.
          </p>
          <Button asChild className="mt-4 rounded-xl shadow-md shadow-primary/20 transition-all duration-300 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5">
            <Link href="/upload">
              <Plus className="mr-2 h-4 w-4" />
              Upload Document
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
