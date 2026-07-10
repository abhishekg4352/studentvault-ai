"use client";

import { useState } from "react";
import { Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { SummaryResult } from "./SummaryResult";
import { SummaryResultSkeleton } from "./SummaryResult";
import { useSummarize } from "./hooks/useSummarize";

export function SummarizeContainer() {
  const [documentId, setDocumentId] = useState("");
  const { result, isLoading, error, summarize, reset } = useSummarize();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!documentId.trim() || isLoading) return;
    await summarize(documentId.trim());
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            PDF Summarizer
          </CardTitle>
          <CardDescription>
            Enter a document ID from the Vault to generate a summary, key
            concepts, exam topics, and practice questions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex items-end gap-3">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="document-id">Document ID</Label>
              <Input
                id="document-id"
                type="text"
                placeholder="Paste a document UUID from the Vault"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                disabled={isLoading}
              />
            </div>
            <Button type="submit" disabled={isLoading || !documentId.trim()}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Summarizing…
                </>
              ) : (
                "Summarize"
              )}
            </Button>
            {(result || error) && (
              <Button type="button" variant="outline" onClick={reset}>
                Reset
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {error && (
        <Card className="border-destructive/30 bg-destructive/10">
          <CardContent className="p-4 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {isLoading && <SummaryResultSkeleton />}

      {result && <SummaryResult data={result} />}
    </div>
  );
}
