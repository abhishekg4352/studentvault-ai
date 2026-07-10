import { Suspense } from "react";
import Link from "next/link";
import {
  FileText,
  Upload,
  Search,
  Home,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { fetchOwnedDocuments } from "@/lib/vault/documents";
import { VaultListClient } from "@/components/vault/VaultListClient";

export const metadata = {
  title: "Vault | StudentVault",
  description: "Your uploaded documents and AI workspaces.",
};

export const dynamic = "force-dynamic";

function VaultHeader() {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Resource Vault</h1>
        <p className="text-sm text-muted-foreground">
          Your uploaded PDFs. Open any document in its AI workspace.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" asChild>
          <Link href="/dashboard">
            <Home className="mr-2 h-4 w-4" />
            Home
          </Link>
        </Button>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search documents…"
            className="w-full pl-8 sm:w-64"
            aria-label="Search documents"
          />
        </div>
        <Button asChild>
          <Link href="/upload">
            <Upload className="mr-2 h-4 w-4" />
            Upload
          </Link>
        </Button>
      </div>
    </header>
  );
}

function EmptyState() {
  return (
    <Card className="border-dashed bg-background/40 backdrop-blur-md">
      <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
        <div className="rounded-full bg-primary/10 p-3">
          <FileText className="h-6 w-6 text-primary" />
        </div>
        <h2 className="text-xl font-semibold">Your vault is empty</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Upload your first PDF to unlock AI summaries, notes, practice
          questions, flashcards, and document-aware chat.
        </p>
        <Button asChild className="mt-2">
          <Link href="/upload">
            <Upload className="mr-2 h-4 w-4" />
            Upload a PDF
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

async function VaultListServer() {
  const documents = await fetchOwnedDocuments();

  if (!documents.ok || documents.documents.length === 0) {
    return <EmptyState />;
  }

  return <VaultListClient initialDocuments={documents.documents} />;
}

function VaultListSkeleton() {
  return (
    <div className="grid gap-3">
      {[0, 1, 2].map((i) => (
        <Card key={i} className="border-border/60 bg-background/60">
          <CardContent className="flex h-20 items-center gap-3 p-4">
            <div className="h-10 w-10 animate-pulse rounded-md bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
            </div>
            <div className="h-8 w-32 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function VaultPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <VaultHeader />

      <Suspense fallback={<VaultListSkeleton />}>
        <VaultListServer />
      </Suspense>
    </div>
  );
}
