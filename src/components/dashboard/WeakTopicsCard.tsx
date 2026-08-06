import { AlertTriangle, BookOpen, MessageSquare, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";

interface WeakTopic {
  topic: string;
  accuracy: number;
  documentId: string;
  documentTitle: string;
  suggestedAction: "review_notes" | "practice_more" | "read_summary";
}

interface WeakTopicsCardProps {
  topics: WeakTopic[];
}

export function WeakTopicsCard({ topics }: WeakTopicsCardProps) {
  if (topics.length === 0) {
    return null;
  }

  const getActionLabel = (action: WeakTopic["suggestedAction"]) => {
    switch (action) {
      case "review_notes":
        return "Revise topic";
      case "practice_more":
        return "Try quiz again";
      case "read_summary":
        return "Read summary";
    }
  };

  const getActionIcon = (action: WeakTopic["suggestedAction"]) => {
    switch (action) {
      case "review_notes":
        return <BookOpen className="h-3.5 w-3.5" />;
      case "practice_more":
        return <Target className="h-3.5 w-3.5" />;
      case "read_summary":
        return <BookOpen className="h-3.5 w-3.5" />;
    }
  };

  const getActionHref = (topic: WeakTopic) => {
    switch (topic.suggestedAction) {
      case "review_notes":
        return `/workspace/${topic.documentId}?tab=learning`;
      case "practice_more":
        return `/workspace/${topic.documentId}?tab=quiz`;
      case "read_summary":
        return `/workspace/${topic.documentId}?tab=learning`;
    }
  };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          Weak Topics
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {topics.slice(0, 4).map((topic, index) => (
            <div
              key={index}
              className="flex items-start gap-3 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{topic.topic}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {topic.documentTitle}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px] text-rose-600 dark:text-rose-400 border-rose-500/30">
                    {Math.round(topic.accuracy * 100)}%
                  </Badge>
                </div>
                <div className="mt-2">
                  <Progress value={topic.accuracy * 100} className="h-1.5" />
                </div>
              </div>
            </div>
          ))}
          
          <div className="flex gap-2 pt-2">
            <Button asChild variant="outline" size="sm" className="flex-1">
              <Link href={`/workspace/${topics[0]?.documentId}?tab=tutor`}>
                <MessageSquare className="h-3.5 w-3.5 mr-2" />
                Ask Tutor
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="flex-1">
              <Link href={getActionHref(topics[0])}>
                {getActionIcon(topics[0].suggestedAction)}
                <span className="ml-2">{getActionLabel(topics[0].suggestedAction)}</span>
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
