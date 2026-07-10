"use client";

import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { useLearningContext } from "@/components/learning/LearningProvider";

export function ExamTopicsCard() {
  const { hub } = useLearningContext();

  if (!hub) {
    return (
      <Card className="border-border/60 bg-background/60 backdrop-blur-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Exam Topics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-4 w-3/4" />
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
          <GraduationCap className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">Exam Topics</CardTitle>
        </CardHeader>
        <CardContent>
          {hub.examTopics.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No exam topics identified.
            </p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {hub.examTopics.map((t, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-primary">•</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
