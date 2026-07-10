"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Brain } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { useLearningContext } from "@/components/learning/LearningProvider";

export function MistakesAndTricksCard() {
  const { hub } = useLearningContext();

  if (!hub) {
    return (
      <Card className="border-border/60 bg-background/60 backdrop-blur-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Common Mistakes & Memory Tricks</CardTitle>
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
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          <CardTitle className="text-base">Common Mistakes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {hub.commonMistakes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No common mistakes identified.
            </p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {hub.commonMistakes.map((m, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-amber-500">⚠</span>
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          )}

          {hub.memoryTricks.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Brain className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold">Memory Tricks</h4>
              </div>
              <ul className="space-y-1.5 text-sm">
                {hub.memoryTricks.map((m, i) => (
                  <li
                    key={i}
                    className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2"
                  >
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
