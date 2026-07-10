"use client";

import { motion } from "framer-motion";
import { Target } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { useLearningContext } from "@/components/learning/LearningProvider";

export function LearningObjectivesCard() {
  const { hub } = useLearningContext();

  if (!hub) {
    return (
      <Card className="border-border/60 bg-background/60 backdrop-blur-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Learning Objectives</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Card className="border-border/60 bg-background/60 backdrop-blur-md">
        <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
          <Target className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">Learning Objectives</CardTitle>
        </CardHeader>
        <CardContent>
          {hub.learningObjectives.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No objectives generated.
            </p>
          ) : (
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
              {hub.learningObjectives.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
