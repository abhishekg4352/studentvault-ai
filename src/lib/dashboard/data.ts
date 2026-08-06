import "server-only";

import { createClient } from "@/lib/supabase/server";
import { localDateStr } from "@/lib/tasks/types";

interface FocusItem {
  type: "quiz" | "weak_topic" | "document" | "flashcard" | "attendance" | "task";
  title: string;
  description: string;
  urgency: "high" | "medium" | "low";
  action?: string;
}

interface DocumentItem {
  id: string;
  title: string;
  course: string | null;
  lastAccessed: string;
  hasQuiz: boolean;
  hasFlashcards: boolean;
  hasTutor: boolean;
}

interface WeakTopic {
  topic: string;
  accuracy: number;
  documentId: string;
  documentTitle: string;
  suggestedAction: "review_notes" | "practice_more" | "read_summary";
}

interface StudyTask {
  id: string;
  title: string;
  description: string;
  type: "summary" | "flashcards" | "quiz" | "revision";
  completed: boolean;
  documentId: string;
  documentTitle: string;
}

interface AttendanceData {
  currentPercent: number;
  requiredPercent: number;
  canMiss: number;
  needToAttend: number;
  isSafe: boolean;
}

interface DashboardData {
  focusItems: FocusItem[];
  documents: DocumentItem[];
  weakTopics: WeakTopic[];
  studyTasks: StudyTask[];
  attendance: AttendanceData | null;
  hasData: boolean;
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      focusItems: [],
      documents: [],
      weakTopics: [],
      studyTasks: [],
      attendance: null,
      hasData: false,
    };
  }

  // Fetch recent documents
  const { data: documents } = await supabase
    .from("documents")
    .select("id, title, course, created_at, updated_at")
    .eq("owner_id", user.id)
    .eq("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(10);

  // Fetch quiz results for weak topics
  const { data: quizResults } = await supabase
    .from("workspace_outputs")
    .select("content, document_id")
    .eq("user_id", user.id)
    .eq("action", "quiz_results")
    .order("updated_at", { ascending: false })
    .limit(5);

  // Fetch learning progress for study tasks
  const { data: learningProgress } = await supabase
    .from("learning_progress")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(10);

  // Check for flashcard data
  const { data: flashcardData } = await supabase
    .from("workspace_outputs")
    .select("document_id")
    .eq("user_id", user.id)
    .eq("action", "flashcards")
    .limit(10);

  // Check for tutor sessions
  const { data: tutorSessions } = await supabase
    .from("tutor_sessions")
    .select("document_id")
    .eq("user_id", user.id)
    .limit(10);

  // Fetch pending academic tasks for focus items
  const { data: academicTasks } = await supabase
    .from("academic_tasks")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .gte("task_date", localDateStr())
    .order("due_at", { ascending: true })
    .limit(10);

  // Process documents
  const flashcardDocIds = new Set(flashcardData?.map(f => f.document_id) || []);
  const tutorDocIds = new Set(tutorSessions?.map(t => t.document_id) || []);
  const quizResultDocIds = new Set(quizResults?.map(q => q.document_id) || []);

  // Check for learning hub data (indicates quiz generation capability)
  const { data: learningHubData } = await supabase
    .from("workspace_outputs")
    .select("document_id")
    .eq("user_id", user.id)
    .eq("action", "learning_hub")
    .limit(10);
  const learningHubDocIds = new Set(learningHubData?.map(h => h.document_id) || []);

  const processedDocuments: DocumentItem[] = (documents || []).map(doc => ({
    id: doc.id,
    title: doc.title,
    course: doc.course,
    lastAccessed: doc.updated_at,
    hasQuiz: quizResultDocIds.has(doc.id),
    hasFlashcards: flashcardDocIds.has(doc.id),
    hasTutor: tutorDocIds.has(doc.id),
  }));

  // Process weak topics from quiz results
  const weakTopics: WeakTopic[] = [];
  for (const quizResult of quizResults || []) {
    const doc = processedDocuments.find(d => d.id === quizResult.document_id);
    if (!doc) continue;

    const content = quizResult.content as Record<string, unknown> | null;
    if (!content || typeof content !== "object") continue;

    const dataField = (content as { data?: unknown }).data;
    if (!dataField || typeof dataField !== "object") continue;

    const quizData = dataField as Record<string, unknown>;

    // Try to get weak topics from topicScores first
    const topicScores = Array.isArray(quizData.topicScores)
      ? (quizData.topicScores as Array<Record<string, unknown>>)
      : [];

    for (const score of topicScores) {
      const accuracy = typeof score.accuracy === "number" ? score.accuracy : 0;
      const topic = typeof score.topic === "string" ? score.topic : "Unknown";
      
      if (accuracy < 0.7) { // Below 70% is considered weak
        weakTopics.push({
          topic,
          accuracy,
          documentId: quizResult.document_id,
          documentTitle: doc.title,
          suggestedAction: "practice_more",
        });
      }
    }

    // Fallback: try to get weak topics directly if topicScores is empty
    if (topicScores.length === 0) {
      const weakTopicsData = Array.isArray(quizData.weakTopics)
        ? (quizData.weakTopics as Array<Record<string, unknown>>)
        : [];

      for (const weakTopic of weakTopicsData) {
        const topic = typeof weakTopic.topic === "string" ? weakTopic.topic : "Unknown";
        const accuracy = typeof weakTopic.accuracy === "number" ? weakTopic.accuracy : 0;
        
        weakTopics.push({
          topic,
          accuracy,
          documentId: quizResult.document_id,
          documentTitle: doc.title,
          suggestedAction: "practice_more",
        });
      }
    }
  }

  // Sort weak topics by accuracy (lowest first)
  weakTopics.sort((a, b) => a.accuracy - b.accuracy);

  // Generate study tasks from learning progress
  const studyTasks: StudyTask[] = [];
  for (const progress of learningProgress || []) {
    const doc = processedDocuments.find(d => d.id === progress.document_id);
    if (!doc) continue;

    if (!progress.summary_done) {
      studyTasks.push({
        id: `${progress.document_id}-summary`,
        title: "Review summary",
        description: "Read the AI-generated summary",
        type: "summary",
        completed: false,
        documentId: progress.document_id,
        documentTitle: doc.title,
      });
    }

    if (!progress.flashcards_done && doc.hasFlashcards) {
      studyTasks.push({
        id: `${progress.document_id}-flashcards`,
        title: "Practice flashcards",
        description: "Review key concepts",
        type: "flashcards",
        completed: false,
        documentId: progress.document_id,
        documentTitle: doc.title,
      });
    }

    if (!progress.questions_done && doc.hasQuiz) {
      studyTasks.push({
        id: `${progress.document_id}-quiz`,
        title: "Complete quiz",
        description: "Test your understanding",
        type: "quiz",
        completed: false,
        documentId: progress.document_id,
        documentTitle: doc.title,
      });
    }

    if (!progress.revision_done) {
      studyTasks.push({
        id: `${progress.document_id}-revision`,
        title: "Finish revision checklist",
        description: "Complete all revision items",
        type: "revision",
        completed: false,
        documentId: progress.document_id,
        documentTitle: doc.title,
      });
    }
  }

  // Generate focus items
  const focusItems: FocusItem[] = [];

  // Add academic tasks based on due date
  const now = new Date();

  for (const task of academicTasks || []) {
    // due_at is null for tasks with no timer set; fall back to the end of the
    // day the task belongs to, or `new Date(null)` would resolve to 1970 and
    // report every timer-less task as decades overdue.
    const dueDate = new Date(task.due_at ?? `${task.task_date}T23:59:59`);
    const diffMs = dueDate.getTime() - now.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    let urgency: "high" | "medium" | "low";
    let description: string;

    if (diffMs < 0) {
      urgency = "high";
      description = "Overdue";
    } else if (diffDays === 0) {
      urgency = "high";
      description = "Due today";
    } else if (diffDays <= 7) {
      urgency = "medium";
      description = `Due in ${diffDays} day${diffDays !== 1 ? 's' : ''}`;
    } else {
      urgency = "low";
      description = `Due ${dueDate.toLocaleDateString()}`;
    }

    focusItems.push({
      type: "task",
      title: task.title,
      description,
      urgency,
      action: "View task",
    });
  }

  // Add weak topics as high priority
  for (const topic of weakTopics.slice(0, 2)) {
    focusItems.push({
      type: "weak_topic",
      title: topic.topic,
      description: `Low accuracy (${Math.round(topic.accuracy * 100)}%) in ${topic.documentTitle}`,
      urgency: "high",
      action: "Revise now",
    });
  }

  // Add pending quizzes - documents with learning hub (can generate quiz) but no completed quiz result
  for (const doc of processedDocuments.slice(0, 2)) {
    if (learningHubDocIds.has(doc.id) && !quizResultDocIds.has(doc.id)) {
      focusItems.push({
        type: "quiz",
        title: `Quiz: ${doc.title}`,
        description: "Test your knowledge",
        urgency: "medium",
        action: "Start quiz",
      });
    }
  }

  // Add recent documents
  for (const doc of processedDocuments.slice(0, 2)) {
    focusItems.push({
      type: "document",
      title: doc.title,
      description: doc.course || "Continue studying",
      urgency: "low",
      action: "Open workspace",
    });
  }

  // Attendance data would need to be stored in the database
  // For now, we'll return null
  const attendance: AttendanceData | null = null;

  const hasData = processedDocuments.length > 0 || weakTopics.length > 0 || studyTasks.length > 0 || (academicTasks?.length ?? 0) > 0;

  return {
    focusItems: focusItems.slice(0, 5),
    documents: processedDocuments.slice(0, 4),
    weakTopics: weakTopics.slice(0, 4),
    studyTasks: studyTasks.slice(0, 5),
    attendance,
    hasData,
  };
}
