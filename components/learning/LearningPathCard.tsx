"use client";

import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Circle,
  Route,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import { useLearningContext } from "@/components/learning/LearningProvider";

export function LearningPathCard() {
  const { hub } = useLearningContext();

  if (!hub) {
    return (
      <Card className="border-border/60 bg-background/60 backdrop-blur-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Learning Path</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const totalMinutes = hub.learningPath.reduce(
    (sum, s) => sum + s.estimatedMinutes,
    0
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Card className="border-border/60 bg-background/60 backdrop-blur-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div className="flex items-center gap-2">
            <Route className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Learning Path</CardTitle>
          </div>
          <Badge variant="outline" className="text-[10px]">
            {hub.learningPath.length} steps · {totalMinutes} min
          </Badge>
        </CardHeader>
        <CardContent>
          {hub.learningPath.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No learning path generated.
            </p>
          ) : (
            <ol className="space-y-2">
              {hub.learningPath.map((step, i) => (
                <li
                  key={`${step.type}-${i}`}
                  className="rounded-md border border-border/60 bg-background/40 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {step.cached ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Step {step.order}
                          </span>
                          <span className="text-sm font-medium">{step.title}</span>
                          {step.cached && (
                            <Badge
                              variant="outline"
                              className="border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400"
                            >
                              Ready
                            </Badge>
                          )}
                        </div>
                        {step.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {step.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      ~{step.estimatedMinutes} min
                    </span>
                  </div>
                  {i < hub.learningPath.length - 1 && (
                    <div className="ml-1.5 mt-1 flex h-3 items-center text-muted-foreground/50 sm:hidden">
                      <ArrowDown className="h-3 w-3" />
                    </div>
                  )}
                  {i < hub.learningPath.length - 1 && (
                    <div className="ml-1.5 mt-1 hidden items-center text-muted-foreground/50 sm:flex">
                      <ArrowRight className="h-3 w-3 rotate-90" />
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
