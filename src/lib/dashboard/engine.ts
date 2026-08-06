import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getStudentProfile } from "@/lib/profile/actions";
import { describeProfile, EDUCATION_LEVELS } from "@/lib/profile/profile";
import { getProfileSections } from "@/lib/profile/dashboard";
import { localDateStr, daysAgo } from "@/lib/tasks/types";
import {
  ensureUserSubjects,
  ensureDashboardSettings,
  loadUserSubjects,
  type SubjectProgressInput,
} from "@/lib/dashboard/catalog";
import { loadOrGenerateRecommendations, type RecommendationSignals } from "@/lib/dashboard/recommendations";
import type {
  ActivityItem,
  AttendanceSnapshot,
  DashboardDefinition,
  FocusItem,
  GpaSnapshot,
  QuickAction,
  ResourceItem,
  SmartCard,
  WeeklyDay,
  WidgetId,
  WidgetSlot,
} from "@/lib/dashboard/types";

// ============================================================================
// Dashboard engine — the single orchestrator behind the dashboard page.
//
//   Student login → fetch profile → determine dashboard type → load widgets
//   → load recommendations → load subjects → load resources → render UI
//
// Nothing here is hardcoded: widget layout comes from the dashboard template
// in the database, subjects come from the subject catalog, recommendations are
// persisted in the recommendations table, and every card is computed from
// real activity data.
// ============================================================================

const ALL_WIDGET_IDS = new Set<WidgetId>([
  "welcome",
  "smart-metrics",
  "today-focus",
  "recommendations",
  "subjects",
  "resources",
  "activity",
  "quick-actions",
  "weekly-progress",
  "learning-score",
  "attendance",
  "profile-links",
]);

interface QuizScore {
  documentId: string;
  accuracy: number; // 0..1
  at: string;
  weakTopics: { topic: string; accuracy: number }[];
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Walk back from today counting consecutive days with any activity. */
function computeStreak(activeDays: Set<string>): number {
  let streak = 0;
  let cursor = startOfLocalDay(new Date());
  // A streak counts as alive if today *or* yesterday has activity.
  if (!activeDays.has(localDateStr(cursor))) {
    cursor = new Date(cursor.getTime() - 86_400_000);
    if (!activeDays.has(localDateStr(cursor))) return 0;
  }
  while (activeDays.has(localDateStr(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  return streak;
}

function parseQuizResults(raw: unknown[]): QuizScore[] {
  const scores: QuizScore[] = [];
  for (const row of raw) {
    const r = row as { document_id?: string; updated_at?: string; content?: Record<string, unknown> };
    const content = r.content;
    const data = (content?.data ?? content) as Record<string, unknown> | undefined;
    if (!data || typeof data !== "object") continue;

    const accuracy =
      typeof data.overallAccuracy === "number"
        ? data.overallAccuracy
        : typeof data.accuracy === "number"
          ? data.accuracy
          : null;

    const topicScores = Array.isArray(data.topicScores)
      ? (data.topicScores as { topic?: string; accuracy?: number }[]).map((t) => ({
          topic: String(t.topic ?? "Unknown"),
          accuracy: typeof t.accuracy === "number" ? t.accuracy : 0,
        }))
      : [];

    const avgFromTopics =
      topicScores.length > 0
        ? topicScores.reduce((sum, t) => sum + t.accuracy, 0) / topicScores.length
        : null;

    const weak = topicScores
      .filter((t) => t.accuracy < 0.7)
      .map((t) => ({ topic: t.topic, accuracy: t.accuracy }));

    scores.push({
      documentId: r.document_id ?? "",
      accuracy: Math.min(1, Math.max(0, accuracy ?? avgFromTopics ?? 0)),
      at: r.updated_at ?? "",
      weakTopics: weak,
    });
  }
  return scores;
}

export async function getDashboardDefinition(): Promise<DashboardDefinition> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const empty = (educationLevel: string | null): DashboardDefinition => ({
    userName: "there",
    educationLevel,
    widgets: [{ id: "welcome", span: "full" }],
    sections: {
      welcome: { profileSummary: "", profileHref: "/profile", goal: null },
      smartCards: [],
      focus: [],
      recommendations: [],
      subjects: [],
      resources: [],
      activity: [],
      quickActions: [],
      weekly: [],
      learningScore: { score: 0, label: "Getting started", caption: "Complete quizzes and learning steps to build your score." },
      attendance: null,
      gpa: null,
      profileLinks: [],
    },
    hasData: false,
    generatedAt: new Date().toISOString(),
  });

  if (!user) return empty(null);

  const profile = await getStudentProfile();
  const educationLevel = profile?.education_level ?? null;

  // 1. Provision profile-driven data (subjects + settings) — idempotent.
  await Promise.all([
    ensureUserSubjects(supabase, user.id, profile ?? { education_level: educationLevel ?? "" }),
    ensureDashboardSettings(supabase, user.id, educationLevel),
  ]);

  // 2. Load raw data in parallel ---------------------------------------------
  const now = new Date().toISOString();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();

  const [
    profileRow,
    documentsRes,
    progressRes,
    quizRes,
    flashcardRes,
    hubRes,
    tutorRes,
    tasksRes,
    sessionsRes,
    metricsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle<{ full_name: string | null }>(),
    supabase
      .from("documents")
      .select("id, title, course, is_starred, created_at, updated_at")
      .eq("owner_id", user.id)
      .eq("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(12),
    supabase.from("learning_progress").select("document_id, summary_done, notes_done, flashcards_done, questions_done, revision_done").eq("user_id", user.id),
    supabase
      .from("workspace_outputs")
      .select("document_id, content, updated_at")
      .eq("user_id", user.id)
      .eq("action", "quiz_results")
      .order("updated_at", { ascending: false })
      .limit(10),
    supabase.from("workspace_outputs").select("document_id, created_at").eq("user_id", user.id).eq("action", "flashcards").limit(20),
    supabase.from("workspace_outputs").select("document_id").eq("user_id", user.id).eq("action", "learning_hub").limit(20),
    supabase
      .from("tutor_sessions")
      .select("id, document_id, title, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(8),
    supabase
      .from("academic_tasks")
      .select("id, title, type, course, due_at, status, task_date, done_on, recurring")
      .eq("user_id", user.id)
      .order("due_at", { ascending: true })
      .limit(30),
    supabase
      .from("study_sessions")
      .select("minutes, started_at")
      .eq("user_id", user.id)
      .gte("started_at", weekAgo)
      .order("started_at", { ascending: false }),
    supabase.from("student_metrics").select("key, value").eq("user_id", user.id),
  ]);

  const documents = documentsRes.data ?? [];
  const learningProgress = progressRes.data ?? [];
  const quizScores = parseQuizResults(quizRes.data ?? []);
  const flashcardDocIds = new Set((flashcardRes.data ?? []).map((r) => r.document_id));
  const hubDocIds = new Set((hubRes.data ?? []).map((r) => r.document_id));
  const tutorSessions = (tutorRes.data ?? []) as { id: string; document_id: string; title: string; updated_at: string }[];
  const academicTasks = (tasksRes.data ?? []) as {
    id: string;
    title: string;
    type: string;
    course: string | null;
    due_at: string;
    status: string;
    task_date: string;
    done_on: string | null;
  }[];
  const studySessions = (sessionsRes.data ?? []) as { minutes: number; started_at: string }[];
  const metrics = metricsRes.data ?? [];

  const progressByDoc = new Map(learningProgress.map((p) => [p.document_id, p]));
  const flashcardDates = (flashcardRes.data ?? []).map((r) => r.created_at);
  const hubDocSet = hubDocIds;

  // 3. Derived maps ----------------------------------------------------------
  const quizByDoc = new Map<string, QuizScore>();
  for (const q of quizScores) {
    if (!quizByDoc.has(q.documentId)) quizByDoc.set(q.documentId, q);
  }

  // Subject progress input — match documents to subjects by course name.
  const docStats = new Map<string, { total: number; done: number }>();
  for (const doc of documents) {
    const subject = (doc.course ?? "").trim().toLowerCase();
    if (!subject) continue;
    const p = progressByDoc.get(doc.id);
    let done = 0;
    if (p) {
      done += p.summary_done ? 1 : 0;
      done += p.notes_done ? 1 : 0;
      done += p.flashcards_done ? 1 : 0;
      done += p.questions_done ? 1 : 0;
      done += p.revision_done ? 1 : 0;
    }
    const entry = docStats.get(subject) ?? { total: 0, done: 0 };
    entry.total += 1;
    entry.done += done;
    docStats.set(subject, entry);
  }
  const quizAccuracyBySubject = new Map<string, number>();
  for (const q of quizScores) {
    const doc = documents.find((d) => d.id === q.documentId);
    if (!doc?.course) continue;
    const key = doc.course.trim().toLowerCase();
    const prev = quizAccuracyBySubject.get(key);
    quizAccuracyBySubject.set(key, prev === undefined ? q.accuracy : (prev + q.accuracy) / 2);
  }

  const progressInput: SubjectProgressInput = { docStats, quizAccuracy: quizAccuracyBySubject };
  const subjects = await loadUserSubjects(supabase, user.id, progressInput);

  // 4. Activity dates → streak / weekly / hours ------------------------------
  const activeDays = new Set<string>();
  const addDay = (iso: string | undefined | null) => {
    if (!iso) return;
    try {
      activeDays.add(localDateStr(new Date(iso)));
    } catch {
      // ignore invalid dates
    }
  };
  for (const d of documents) addDay(d.created_at);
  for (const d of flashcardDates) addDay(d);
  for (const t of tutorSessions) addDay(t.updated_at);
  for (const s of studySessions) addDay(s.started_at);
  for (const t of academicTasks) addDay(t.done_on);
  quizRes.data?.forEach((r) => addDay((r as { updated_at?: string }).updated_at));

  const streak = computeStreak(activeDays);
  const totalMinutes = studySessions.reduce((sum, s) => sum + (s.minutes || 0), 0);
  const hoursStudied = totalMinutes / 60;

  // 5. Weekly progress --------------------------------------------------------
  const weekly: WeeklyDay[] = [];
  const dailyActivity = new Map<string, { count: number; minutes: number }>();
  const bump = (date: string, minutes = 0) => {
    const entry = dailyActivity.get(date) ?? { count: 0, minutes: 0 };
    entry.count += 1;
    entry.minutes += minutes;
    dailyActivity.set(date, entry);
  };
  for (let i = 6; i >= 0; i--) {
    const date = daysAgo(i);
    for (const t of academicTasks) {
      if (t.done_on === date) bump(date);
    }
    for (const q of quizScores) {
      if (q.at && localDateStr(new Date(q.at)) === date) bump(date);
    }
    for (const s of studySessions) {
      if (localDateStr(new Date(s.started_at)) === date) bump(date, s.minutes);
    }
  }
  const maxDaily = Math.max(1, ...Array.from(dailyActivity.values()).map((v) => v.count));
  for (let i = 6; i >= 0; i--) {
    const date = daysAgo(i);
    const entry = dailyActivity.get(date) ?? { count: 0, minutes: 0 };
    const d = new Date(`${date}T00:00:00`);
    weekly.push({
      day: d.toLocaleDateString("en-US", { weekday: "short" }),
      date,
      value: Math.round((entry.count / maxDaily) * 100),
      minutes: entry.minutes,
    });
  }

  // 6. Weak topics -------------------------------------------------------------
  const weakTopics = quizScores
    .flatMap((q) =>
      q.weakTopics.map((w) => ({
        topic: w.topic,
        accuracy: w.accuracy,
        documentTitle: documents.find((d) => d.id === q.documentId)?.title ?? "document",
      }))
    )
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 4);

  // 7. Learning score -----------------------------------------------------------
  const quizAvg =
    quizScores.length > 0 ? quizScores.reduce((sum, q) => sum + q.accuracy, 0) / quizScores.length : null;
  const pipelineDone =
    learningProgress.length > 0
      ? learningProgress.reduce((sum, p) => {
          let d = 0;
          d += p.summary_done ? 1 : 0;
          d += p.notes_done ? 1 : 0;
          d += p.flashcards_done ? 1 : 0;
          d += p.questions_done ? 1 : 0;
          d += p.revision_done ? 1 : 0;
          return sum + d / 5;
        }, 0) / learningProgress.length
      : 0;
  const consistency = Math.min(1, streak / 10);
  const learningScore = Math.round((quizAvg ?? 0) * 40 + pipelineDone * 30 + consistency * 30);
  const scoreLabel =
    learningScore >= 85 ? "Excellent" : learningScore >= 70 ? "Great" : learningScore >= 50 ? "On track" : learningScore >= 30 ? "Getting there" : "Just starting";

  // 8. Smart cards ---------------------------------------------------------------
  const pendingTasks = academicTasks.filter((t) => t.status === "pending");
  const upcomingExams = pendingTasks.filter((t) => t.type === "exam" && new Date(t.due_at).getTime() > Date.now() - 86_400_000);
  const resourceCount =
    documents.length +
    ((await supabase.from("previous_papers").select("id", { count: "exact", head: true }).eq("owner_id", user.id)).count ?? 0) +
    ((await supabase.from("generated_papers").select("id", { count: "exact", head: true }).eq("user_id", user.id)).count ?? 0);

  const attendanceMetric = metrics.find((m) => m.key === "attendance");
  const attendance: AttendanceSnapshot | null = attendanceMetric
    ? (attendanceMetric.value as unknown as AttendanceSnapshot)
    : null;
  const gpaMetric = metrics.find((m) => m.key === "gpa");
  const gpa: GpaSnapshot | null = gpaMetric
    ? (gpaMetric.value as unknown as GpaSnapshot)
    : null;

  const smartCards: SmartCard[] = [
    {
      id: "streak",
      label: "Study Streak",
      display: `${streak} day${streak === 1 ? "" : "s"}`,
      value: streak,
      unit: streak === 1 ? "day" : "days",
      icon: "Flame",
      color: "orange",
      hint: streak > 0 ? "Keep the momentum going" : "Do one small session today",
      href: "/tools/pomodoro",
    },
    {
      id: "hours",
      label: "Hours Studied",
      display:
        hoursStudied >= 1
          ? `${hoursStudied >= 10 ? Math.round(hoursStudied) : hoursStudied.toFixed(1)} hrs`
          : `${totalMinutes} min`,
      value: Math.round(totalMinutes),
      unit: "min",
      icon: "Timer",
      color: "violet",
      hint: "Recorded focus sessions",
      href: "/tools/pomodoro",
    },
    {
      id: "tasks",
      label: "Pending Tasks",
      display: `${pendingTasks.length}`,
      value: pendingTasks.length,
      icon: "ListChecks",
      color: "blue",
      hint: pendingTasks.length > 0 ? "Waiting on you" : "All caught up",
      href: "/tasks",
    },
    {
      id: "resources",
      label: "Resources",
      display: `${resourceCount}`,
      value: resourceCount,
      icon: "FolderOpen",
      color: "emerald",
      hint: "In your vault",
      href: "/vault",
    },
  ];

  if (upcomingExams.length > 0) {
    smartCards.push({
      id: "exams",
      label: "Upcoming Exams",
      display: `${upcomingExams.length}`,
      value: upcomingExams.length,
      icon: "Trophy",
      color: "amber",
      hint: upcomingExams[0]?.title ?? "Mark your calendar",
      href: "/tasks",
    });
  }
  if (attendance) {
    smartCards.push({
      id: "attendance",
      label: "Attendance",
      display: `${attendance.currentPercent.toFixed(1)}%`,
      value: Math.round(attendance.currentPercent),
      unit: "%",
      icon: "CalendarCheck",
      color: attendance.isSafe ? "emerald" : "rose",
      hint: attendance.isSafe
        ? `Can miss ${attendance.canMiss} more classes`
        : `Need ${attendance.needToAttend} more classes`,
      href: "/tools/attendance",
    });
  }
  if (gpa) {
    smartCards.push({
      id: "gpa",
      label: gpa.scale === "10" ? "CGPA" : "GPA",
      display: gpa.gpa.toFixed(2),
      value: gpa.gpa,
      icon: "GraduationCap",
      color: "fuchsia",
      hint: gpa.label,
      href: "/tools/gpa",
    });
  }
  const weekAvg = weekly.length > 0 ? Math.round(weekly.reduce((sum, w) => sum + w.value, 0) / weekly.length) : 0;
  smartCards.push({
    id: "weekly",
    label: "Weekly Progress",
    display: `${weekAvg}%`,
    value: weekAvg,
    unit: "%",
    icon: "BarChart3",
    color: "teal",
    hint: "Last 7 days",
  });
  smartCards.push({
    id: "score",
    label: "Learning Score",
    display: `${learningScore}/100`,
    value: learningScore,
    unit: "/100",
    icon: "Brain",
    color: "fuchsia",
    hint: scoreLabel,
  });

  // 9. Today's focus --------------------------------------------------------------
  const focus: FocusItem[] = [];
  const nowMs = Date.now();
  for (const task of pendingTasks) {
    const due = new Date(task.due_at).getTime();
    const diffDays = Math.ceil((due - nowMs) / 86_400_000);
    if (diffDays > 7) continue;
    focus.push({
      id: `task-${task.id}`,
      kind: task.type === "exam" ? "exam" : "task",
      title: task.title,
      description: task.course ? `${task.course} · ${task.type}` : task.type,
      urgency: diffDays <= 0 ? "high" : diffDays <= 2 ? "medium" : "low",
      href: "/tasks",
      timeLabel: diffDays < 0 ? "Overdue" : diffDays === 0 ? "Today" : `In ${diffDays}d`,
    });
    if (focus.length >= 3) break;
  }
  for (const topic of weakTopics.slice(0, 2)) {
    focus.push({
      id: `weak-${topic.topic}`,
      kind: "weak_topic",
      title: `Revise ${topic.topic}`,
      description: `${Math.round(topic.accuracy * 100)}% accuracy — below mastery`,
      urgency: "high",
      href: "/workspace",
      timeLabel: "Weak",
    });
  }
  for (const doc of documents.slice(0, 2)) {
    const hasQuiz = hubDocSet.has(doc.id) && !quizByDoc.has(doc.id);
    if (hasQuiz) {
      focus.push({
        id: `quiz-${doc.id}`,
        kind: "quiz",
        title: `Quiz: ${doc.title}`,
        description: "You've studied this — test yourself",
        urgency: "medium",
        href: `/workspace/${doc.id}`,
        timeLabel: "Ready",
      });
    } else {
      focus.push({
        id: `doc-${doc.id}`,
        kind: "document",
        title: doc.title,
        description: doc.course ?? "Continue studying",
        urgency: "low",
        href: `/workspace/${doc.id}`,
        timeLabel: "Continue",
      });
    }
    if (focus.length >= 5) break;
  }
  if (focus.length === 0 && streak === 0) {
    focus.push({
      id: "kickstart",
      kind: "streak",
      title: "Set up your first study session",
      description: "Upload a PDF or start a 25-minute focus block",
      urgency: "low",
      href: "/tools/pomodoro",
      timeLabel: "New",
    });
  }

  // 10. Resources -----------------------------------------------------------------
  const resources: ResourceItem[] = documents.slice(0, 5).map((d) => ({
    id: d.id,
    title: d.title,
    kind: "document" as const,
    subtitle: d.course ?? "Document",
    updatedAt: d.updated_at,
    href: `/workspace/${d.id}`,
    starred: d.is_starred,
  }));

  // 11. Recent activity -------------------------------------------------------------
  const activity: ActivityItem[] = [];
  for (const d of documents.slice(0, 4)) {
    activity.push({
      id: `doc-${d.id}`,
      kind: "upload",
      title: d.title,
      detail: d.course ? `Added to ${d.course}` : "Added to vault",
      at: d.created_at,
      href: `/workspace/${d.id}`,
    });
  }
  for (const t of tutorSessions.slice(0, 4)) {
    activity.push({
      id: `chat-${t.id}`,
      kind: "chat",
      title: t.title,
      detail: "AI tutor session",
      at: t.updated_at,
      href: `/workspace/${t.document_id}`,
    });
  }
  for (const q of quizScores.slice(0, 3)) {
    const doc = documents.find((d) => d.id === q.documentId);
    activity.push({
      id: `quiz-${q.documentId}-${q.at}`,
      kind: "quiz",
      title: doc ? `Quiz on ${doc.title}` : "Completed a quiz",
      detail: `${Math.round(q.accuracy * 100)}% accuracy`,
      at: q.at,
      href: doc ? `/workspace/${doc.id}` : undefined,
    });
  }
  for (const doc of documents.slice(0, 3)) {
    if (flashcardDocIds.has(doc.id)) {
      activity.push({
        id: `fc-${doc.id}`,
        kind: "flashcards",
        title: `Flashcards for ${doc.title}`,
        detail: "Generated study cards",
        at: doc.updated_at,
        href: `/workspace/${doc.id}`,
      });
    }
  }
  const doneTasks = academicTasks.filter((t) => t.status === "completed").slice(0, 3);
  for (const t of doneTasks) {
    activity.push({
      id: `done-${t.id}`,
      kind: "task_done",
      title: t.title,
      detail: "Task completed",
      at: t.done_on ?? t.due_at,
      href: "/tasks",
    });
  }
  activity.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  // 12. Quick actions (profile-aware) ------------------------------------------------
  const quickActions: QuickAction[] = [
    { id: "upload", title: "Upload PDF", description: "Add notes or study material", href: "/vault", icon: "Upload", color: "blue" },
    { id: "tutor", title: "Open AI Tutor", description: "Ask anything, anytime", href: "/chat", icon: "Brain", color: "violet" },
    { id: "notes", title: "Create Notes", description: "Summarize a document", href: "/workspace", icon: "FileText", color: "emerald" },
    { id: "quiz", title: "Start Quiz", description: "Test your understanding", href: "/workspace", icon: "Target", color: "amber" },
    { id: "planner", title: "Open Planner", description: "Plan tasks & deadlines", href: "/tasks", icon: "CalendarClock", color: "rose" },
    { id: "workspace", title: "Open Workspace", description: "Learning hub for your PDFs", href: "/workspace", icon: "FolderOpen", color: "sky" },
  ];
  const profileExtras: QuickAction[] = (() => {
    switch (educationLevel) {
      case "school":
        return [
          { id: "ncert", title: "NCERT Resources", description: "Chapter-wise study material", href: "/vault", icon: "BookOpen", color: "emerald" },
          { id: "daily-quiz", title: "Daily Quiz", description: "Practice daily", href: "/workspace", icon: "ListChecks", color: "amber" },
        ];
      case "college":
      case "diploma":
        return [
          { id: "attendance", title: "Attendance", description: "Classes you can miss", href: "/tools/attendance", icon: "CalendarCheck", color: "emerald" },
          { id: "gpa", title: "GPA / CGPA", description: "Semester performance", href: "/tools/gpa", icon: "Calculator", color: "violet" },
        ];
      case "competitive":
        return [
          { id: "mocks", title: "Mock Tests", description: "Exam simulation", href: "/papers", icon: "Trophy", color: "amber" },
          { id: "pyqs", title: "Previous Papers", description: "Real exam questions", href: "/papers", icon: "FileText", color: "rose" },
        ];
      case "placement":
        return [
          { id: "dsa", title: "DSA Practice", description: "Daily problem", href: "/workspace", icon: "Code2", color: "blue" },
          { id: "interview", title: "Mock Interview", description: "Practice with the AI", href: "/chat", icon: "Users", color: "violet" },
        ];
      case "professional":
        return [
          { id: "upskill", title: "Upskill", description: "Learn something new", href: "/workspace", icon: "Rocket", color: "emerald" },
          { id: "vault", title: "Resource Vault", description: "Your knowledge base", href: "/vault", icon: "FolderOpen", color: "blue" },
        ];
      default:
        return [];
    }
  })();
  quickActions.push(...profileExtras);

  // 13. Widget layout from the database template + user settings --------------------
  const [templateRes, settingsRes] = await Promise.all([
    educationLevel
      ? supabase.from("dashboard_templates").select("widgets").eq("education_level", educationLevel).maybeSingle<{ widgets: unknown }>()
      : Promise.resolve({ data: null }),
    supabase.from("dashboard_settings").select("widget_order, hidden_widgets").eq("user_id", user.id).maybeSingle(),
  ]);

  const templateSlots = Array.isArray(templateRes?.data?.widgets)
    ? (templateRes.data.widgets as WidgetSlot[]).filter((s) => s && ALL_WIDGET_IDS.has(s.id))
    : [];
  const spanByWidget = new Map(templateSlots.map((s) => [s.id, s.span]));
  const userOrder = settingsRes?.data?.widget_order;
  const hiddenValues = Array.isArray(settingsRes?.data?.hidden_widgets) ? settingsRes.data.hidden_widgets : [];
  const hidden = new Set<string>(hiddenValues.filter((v): v is string => typeof v === "string"));

  let widgets: WidgetSlot[] = [];
  if (Array.isArray(userOrder) && userOrder.length > 0) {
    widgets = (userOrder as string[])
      .filter((id): id is WidgetId => ALL_WIDGET_IDS.has(id as WidgetId))
      .map((id) => ({ id, span: spanByWidget.get(id) ?? "full" }));
  } else if (templateSlots.length > 0) {
    widgets = templateSlots;
  } else {
    widgets = [
      { id: "welcome", span: "full" },
      { id: "smart-metrics", span: "full" },
      { id: "today-focus", span: "half" },
      { id: "recommendations", span: "half" },
      { id: "subjects", span: "full" },
      { id: "quick-actions", span: "full" },
    ];
  }
  widgets = widgets.filter((w) => !hidden.has(w.id));
  if (!widgets.some((w) => w.id === "welcome")) {
    widgets.unshift({ id: "welcome", span: "full" });
  }

  // 14. Recommendations ----------------------------------------------------------------
  const levelLabel = EDUCATION_LEVELS.find((l) => l.value === educationLevel)?.label ?? "student";
  const signals: RecommendationSignals = {
    tasks: pendingTasks.map((t) => ({ id: t.id, title: t.title, type: t.type, dueAt: t.due_at })),
    weakTopics,
    documents: documents.map((d) => {
      const p = progressByDoc.get(d.id);
      return {
        id: d.id,
        title: d.title,
        course: d.course,
        summaryDone: p?.summary_done ?? false,
        notesDone: p?.notes_done ?? false,
        flashcardsDone: p?.flashcards_done ?? false,
        questionsDone: p?.questions_done ?? false,
        revisionDone: p?.revision_done ?? false,
        hasFlashcards: flashcardDocIds.has(d.id),
        hasQuiz: hubDocSet.has(d.id),
        hasTutor: tutorSessions.some((t) => t.document_id === d.id),
      };
    }),
    streak,
    activeDays: activeDays.size,
    attendance: attendance
      ? { isSafe: attendance.isSafe, currentPercent: attendance.currentPercent, requiredPercent: attendance.requiredPercent }
      : null,
    hoursStudied,
    levelLabel,
  };
  const recommendations = await loadOrGenerateRecommendations(supabase, user.id, signals);

  // Profile-driven quick links (subject maps + module sections per profile).
  const profileLinks = getProfileSections(profile);

  // 15. Assemble -----------------------------------------------------------------------
  const hasData =
    documents.length > 0 ||
    learningProgress.length > 0 ||
    quizScores.length > 0 ||
    pendingTasks.length > 0 ||
    studySessions.length > 0;

  const firstName = profileRow?.data?.full_name?.split(" ")[0] ?? "there";

  return {
    userName: firstName,
    educationLevel,
    widgets,
    sections: {
      welcome: {
        profileSummary: describeProfile(profile ?? { education_level: educationLevel ?? "" }),
        profileHref: "/profile",
        goal: profile?.career_goal ?? null,
      },
      smartCards,
      focus: focus.slice(0, 5),
      recommendations: recommendations.slice(0, 5),
      subjects,
      resources,
      activity: activity.slice(0, 7),
      quickActions,
      weekly,
      learningScore: { score: learningScore, label: scoreLabel, caption: "Blend of quiz accuracy, learning pipeline & consistency." },
      attendance,
      gpa,
      profileLinks,
    },
    hasData,
    generatedAt: now,
  };
}
