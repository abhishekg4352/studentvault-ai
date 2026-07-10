"use client";

import { motion } from "framer-motion";
import { BookMarked, FunctionSquare } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { useLearningContext } from "@/components/learning/LearningProvider";

export function DefinitionsAndFormulaeCard() {
  const { hub } = useLearningContext();

  if (!hub) {
    return (
      <Card className="border-border/60 bg-background/60 backdrop-blur-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Definitions & Formulae</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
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
          <BookMarked className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">Important Definitions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!hub.importantDefinitions || hub.importantDefinitions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No definitions extracted.
            </p>
          ) : (
            <dl className="grid gap-3 sm:grid-cols-2">
              {hub.importantDefinitions.map((d, i) => (
                <div
                  key={i}
                  className="rounded-md border border-border/60 bg-background/40 p-3"
                >
                  <dt className="text-xs font-semibold uppercase tracking-wide text-primary">
                    {d.term}
                  </dt>
                  <dd className="mt-1 text-sm leading-relaxed">
                    {d.definition}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {hub.importantFormulae && hub.importantFormulae.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-2">
                <FunctionSquare className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold">Important Formulae</h4>
              </div>
              <ul className="space-y-1.5 text-sm">
                {hub.importantFormulae.map((f, i) => (
                  <li
                    key={i}
                    className="rounded-md border border-border/60 bg-background/40 px-3 py-2 font-mono text-xs"
                  >
                    {f}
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
