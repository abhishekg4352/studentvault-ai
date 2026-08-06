import { CheckCircle2, Circle, BookOpen, Brain, Target, ListChecks } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface StudyTask {
  id: string;
  title: string;
  description: string;
  type: "summary" | "flashcards" | "quiz" | "revision";
  completed: boolean;
  documentId: string;
  documentTitle: string;
}

interface StudyTasksCardProps {
  tasks: StudyTask[];
}

export function StudyTasksCard({ tasks }: StudyTasksCardProps) {
  if (tasks.length === 0) {
    return null;
  }

  const getTaskIcon = (type: StudyTask["type"]) => {
    switch (type) {
      case "summary":
        return <BookOpen className="h-4 w-4" />;
      case "flashcards":
        return <Brain className="h-4 w-4" />;
      case "quiz":
        return <Target className="h-4 w-4" />;
      case "revision":
        return <ListChecks className="h-4 w-4" />;
    }
  };

  const getTaskColor = (type: StudyTask["type"]) => {
    switch (type) {
      case "summary":
        return "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30";
      case "flashcards":
        return "text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30";
      case "quiz":
        return "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30";
      case "revision":
        return "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30";
    }
  };

  const getTaskHref = (task: StudyTask) => {
    switch (task.type) {
      case "summary":
        return `/workspace/${task.documentId}?tab=learning`;
      case "flashcards":
        return `/workspace/${task.documentId}?tab=learning`;
      case "quiz":
        return `/workspace/${task.documentId}?tab=quiz`;
      case "revision":
        return `/workspace/${task.documentId}?tab=learning`;
    }
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const progress = tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-primary" />
            Study Tasks
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            {completedCount}/{tasks.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300" 
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="shrink-0">{Math.round(progress)}%</span>
          </div>

          <div className="space-y-2">
            {tasks.slice(0, 5).map((task) => (
              <Link
                key={task.id}
                href={getTaskHref(task)}
                className={cn(
                  "block"
                )}
              >
                <div
                  className={cn(
                    "flex items-start gap-3 rounded-lg border p-3 transition-colors",
                    task.completed 
                      ? "border-border/30 bg-muted/30 opacity-70" 
                      : "border-border/50 bg-background/40 hover:bg-muted/50"
                  )}
                >
                  <div className="mt-0.5 shrink-0">
                    {task.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          "text-sm font-medium",
                          task.completed && "line-through text-muted-foreground"
                        )}>
                          {task.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {task.documentTitle}
                        </p>
                      </div>
                      <div className={cn(
                        "rounded-full p-1.5 shrink-0",
                        getTaskColor(task.type)
                      )}>
                        {getTaskIcon(task.type)}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {!tasks.every(t => t.completed) && (
            <Button asChild variant="outline" size="sm" className="w-full mt-2">
              <Link href={getTaskHref(tasks.find(t => !t.completed) || tasks[0])}>
                Continue Tasks
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
