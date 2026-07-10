"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { RefreshCcw, AlertTriangle, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { LearningProvider, useLearningContext } from "./LearningProvider";
import { DocumentOverviewCard } from "./DocumentOverviewCard";
import { KeyConceptsCard } from "./KeyConceptsCard";
import { LearningObjectivesCard } from "./LearningObjectivesCard";
import { ExamTopicsCard } from "./ExamTopicsCard";
import { DefinitionsAndFormulaeCard } from "./DefinitionsAndFormulaeCard";
import { MistakesAndTricksCard } from "./MistakesAndTricksCard";
import { RevisionChecklistCard } from "./RevisionChecklistCard";
import { LearningPathCard } from "./LearningPathCard";
import { FutureModulesPlaceholder } from "./FutureModulesPlaceholder";

interface LearningHubProps {
  documentId: string;
  initialHub?: import("@/lib/learning/types").LearningHubResult | null;
}

export function LearningHub({ documentId, initialHub }: LearningHubProps) {
  return (
    <LearningProvider documentId={documentId} initialHub={initialHub ?? null}>
      <LearningHubInner />
    </LearningProvider>
  );
}

function LearningHubInner() {
  const { hub, isLoading, error, build } = useLearningContext();

  useEffect(() => {
    if (!hub && !isLoading && !error) {
      void build();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h1 className="text-2xl font-semibold tracking-tight">
              Learning Hub
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            A complete learning profile generated from your document.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void build({ regenerate: true })}
          disabled={isLoading}
          aria-label="Regenerate learning hub"
        >
          <RefreshCcw className="mr-2 h-4 w-4" />
          Regenerate
        </Button>
      </header>

      {error && (
        <Card className="border-destructive/30 bg-destructive/10">
          <CardContent className="flex items-center gap-3 py-4 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              className="ml-auto"
              onClick={() => void build({ regenerate: true })}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {!hub && isLoading && (
        <div className="flex flex-col gap-6">
          <DocumentOverviewCard />
          <KeyConceptsCard />
          <LearningObjectivesCard />
          <DefinitionsAndFormulaeCard />
        </div>
      )}

      {hub && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-6"
        >
          <DocumentOverviewCard />
          <KeyConceptsCard />
          <LearningObjectivesCard />
          <ExamTopicsCard />
          <DefinitionsAndFormulaeCard />
          <MistakesAndTricksCard />
          <RevisionChecklistCard />
          <LearningPathCard />
          <FutureModulesPlaceholder />
        </motion.div>
      )}
    </div>
  );
}
