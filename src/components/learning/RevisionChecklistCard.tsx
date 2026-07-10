"use client";

import { motion } from "framer-motion";
import { ListChecks } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { useLearningContext } from "@/components/learning/LearningProvider";

export function RevisionChecklistCard() {
  const { hub } = useLearningContext();

  if (!hub) {
    return (
      <Card className="border-border/60 bg-background/60 backdrop-blur-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Revision Checklist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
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
          <ListChecks className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">Revision Checklist</CardTitle>
        </CardHeader>
        <CardContent>
          {hub.revisionChecklist.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No checklist items generated.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {hub.revisionChecklist.map((item, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 rounded-md border border-border/60 bg-background/40 px-3 py-2"
                >
                  <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span className="leading-relaxed">{item.item}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
