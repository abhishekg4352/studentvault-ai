import { AlertTriangle, BookOpen, Clock, Target, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface FocusItem {
  type: "quiz" | "weak_topic" | "document" | "flashcard" | "attendance" | "task";
  title: string;
  description: string;
  urgency: "high" | "medium" | "low";
  action?: string;
}

interface TodayFocusCardProps {
  items: FocusItem[];
}

export function TodayFocusCard({ items }: TodayFocusCardProps) {
  if (items.length === 0) {
    return null;
  }

  const getIcon = (type: FocusItem["type"]) => {
    switch (type) {
      case "quiz":
        return <Target className="h-4 w-4" />;
      case "weak_topic":
        return <AlertTriangle className="h-4 w-4" />;
      case "document":
        return <BookOpen className="h-4 w-4" />;
      case "flashcard":
        return <Clock className="h-4 w-4" />;
      case "attendance":
        return <AlertTriangle className="h-4 w-4" />;
      case "task":
        return <Calendar className="h-4 w-4" />;
    }
  };

  const getUrgencyColor = (urgency: FocusItem["urgency"]) => {
    switch (urgency) {
      case "high":
        return "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20";
      case "medium":
        return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20";
      case "low":
        return "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20";
    }
  };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          Today&apos;s Focus
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {items.slice(0, 5).map((item, index) => (
            <Link
              key={index}
              href={item.type === "task" ? "/tasks" : "#"}
              className={cn(
                "block"
              )}
            >
              <div
                className={cn(
                  "flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50",
                  getUrgencyColor(item.urgency)
                )}
              >
                <div className="mt-0.5 shrink-0">
                  {getIcon(item.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {item.description}
                  </p>
                  {item.action && (
                    <p className="text-xs font-medium mt-1 text-primary">
                      {item.action}
                    </p>
                  )}
                </div>
                <Badge variant="outline" className="shrink-0 text-[10px]">
                  {item.urgency}
                </Badge>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
