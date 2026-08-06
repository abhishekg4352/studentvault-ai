import { BookOpen, Brain, MessageSquare, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface DocumentItem {
  id: string;
  title: string;
  course: string | null;
  lastAccessed: string;
  hasQuiz: boolean;
  hasFlashcards: boolean;
  hasTutor: boolean;
}

interface ContinueStudyingCardProps {
  documents: DocumentItem[];
}

export function ContinueStudyingCard({ documents }: ContinueStudyingCardProps) {
  if (documents.length === 0) {
    return null;
  }

  const getActions = (doc: DocumentItem) => {
    const actions = [];
    
    if (doc.hasQuiz) {
      actions.push({
        icon: <Target className="h-3.5 w-3.5" />,
        label: "Quiz",
        href: `/workspace/${doc.id}?tab=quiz`,
      });
    }
    
    if (doc.hasFlashcards) {
      actions.push({
        icon: <Brain className="h-3.5 w-3.5" />,
        label: "Flashcards",
        href: `/workspace/${doc.id}?tab=learning`,
      });
    }
    
    if (doc.hasTutor) {
      actions.push({
        icon: <MessageSquare className="h-3.5 w-3.5" />,
        label: "Tutor",
        href: `/workspace/${doc.id}?tab=tutor`,
      });
    }
    
    actions.push({
      icon: <BookOpen className="h-3.5 w-3.5" />,
      label: "Open",
      href: `/workspace/${doc.id}`,
    });
    
    return actions;
  };

  const formatLastAccessed = (date: string) => {
    const now = new Date();
    const then = new Date(date);
    const diffMs = now.getTime() - then.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return then.toLocaleDateString();
  };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" />
          Continue Studying
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {documents.slice(0, 4).map((doc) => (
            <div
              key={doc.id}
              className="flex items-start gap-3 rounded-lg border border-border/50 bg-background/40 p-3 transition-colors hover:bg-muted/50"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{doc.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {doc.course && (
                        <Badge variant="outline" className="text-[10px]">
                          {doc.course}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {formatLastAccessed(doc.lastAccessed)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                {getActions(doc).slice(0, 3).map((action, idx) => (
                  <Button
                    key={idx}
                    asChild
                    variant="ghost"
                    size="sm"
                    className={cn(
                      "h-7 w-7 p-0",
                      idx === 0 && "bg-primary/10 text-primary hover:bg-primary/20"
                    )}
                  >
                    <Link href={action.href} title={action.label}>
                      {action.icon}
                    </Link>
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
