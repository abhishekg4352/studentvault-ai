import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers,
  Sparkles,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { fetchOwnedDocuments } from "@/lib/vault/documents";
import { getStudentProfile } from "@/lib/profile/actions";
import { formatBytes, formatDate, getFileTypeLabel } from "@/components/vault/vault-row-helpers";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "AI Learning Workspace | StudentVault",
  description: "Open a document to start learning in the AI workspace.",
};

export const dynamic = "force-dynamic";

const TYPE_COLORS: Record<string, string> = {
  PDF: "from-rose-500/15 to-rose-500/5 text-rose-600 dark:text-rose-400",
  DOCX: "from-sky-500/15 to-sky-500/5 text-sky-600 dark:text-sky-400",
  PPTX: "from-amber-500/15 to-amber-500/5 text-amber-600 dark:text-amber-400",
  TXT: "from-emerald-500/15 to-emerald-500/5 text-emerald-600 dark:text-emerald-400",
  MD: "from-teal-500/15 to-teal-500/5 text-teal-600 dark:text-teal-400",
  Image: "from-violet-500/15 to-violet-500/5 text-violet-600 dark:text-violet-400",
  File: "from-muted to-muted/50 text-muted-foreground",
};

async function WorkspacePicker() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { documents } = await fetchOwnedDocuments();
  await getStudentProfile().catch(() => null);

  const name = user.email?.split("@")[0]?.trim() || "";

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border/60 frosted p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-primary/10">
                <BrainCircuit className="h-5 w-5 text-violet-500" />
              </span>
              <Badge variant="outline" className="border-violet-500/30 bg-violet-500/5 text-violet-600 dark:text-violet-400">
                <Sparkles className="mr-1 h-3 w-3" />
                AI Learning Workspace
              </Badge>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">
              Open {name ? `${name}&#39;s` : "your"} workspace
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Pick a document to launch the split-screen workspace — AI chat grounded in the text,
              smart notes, flashcards, quizzes, mind maps, highlights and real-time discussion.
            </p>
          </div>
          <Button asChild className="shrink-0 rounded-xl">
            <Link href="/vault">
              <FolderOpen className="mr-1.5 h-4 w-4" />
              Upload to Vault
            </Link>
          </Button>
        </div>
      </section>

      {/* Document list */}
      {documents.length === 0 ? (
        <section className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border/70 bg-background/40 px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <BookOpen className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">No documents yet</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Upload PDFs, notes, PYQs or lab manuals to the Smart Vault, then open any of them
              here to start learning with AI.
            </p>
          </div>
          <Button asChild className="rounded-xl">
            <Link href="/vault">
              <FolderOpen className="mr-1.5 h-4 w-4" />
              Go to Smart Vault
            </Link>
          </Button>
        </section>
      ) : (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Your documents
              <Badge variant="secondary" className="rounded-full text-[10px]">
                {documents.length}
              </Badge>
            </h2>
            <p className="text-xs text-muted-foreground">Click any document to open its workspace</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => {
              const typeLabel = getFileTypeLabel(doc.mime_type ?? "");
              const typeColor = TYPE_COLORS[typeLabel] ?? TYPE_COLORS.File;
              return (
                <Link
                  key={doc.id}
                  href={`/workspace/${doc.id}`}
                  className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/50 p-4 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
                >
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${typeColor}`}
                    >
                      <FileText className="h-5 w-5" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                  <p className="line-clamp-2 text-sm font-semibold leading-snug">{doc.title}</p>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Badge variant="outline" className="rounded-md px-1.5 py-0 text-[10px] font-medium">
                      {typeLabel}
                    </Badge>
                    {doc.size_bytes != null && <span>{formatBytes(doc.size_bytes)}</span>}
                    <span className="ml-auto">{formatDate(doc.created_at)}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5 border-t border-border/40 pt-3 text-[11px] font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                    <GraduationCap className="h-3.5 w-3.5" />
                    Open workspace
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* What you can do */}
      <section className="grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: BrainCircuit,
            title: "Chat with the document",
            desc: "Ask anything — the AI answers only from your document's text.",
            tint: "text-violet-500 bg-violet-500/10",
          },
          {
            icon: Layers,
            title: "Generate study material",
            desc: "Flashcards, quizzes, notes and mind maps — one click away.",
            tint: "text-amber-500 bg-amber-500/10",
          },
          {
            icon: GraduationCap,
            title: "Track your progress",
            desc: "Study time, confidence and quiz scores saved per document.",
            tint: "text-emerald-500 bg-emerald-500/10",
          },
        ].map((f) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              className="rounded-2xl border border-border/60 bg-card/40 p-4 backdrop-blur-sm"
            >
              <span className={`mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg ${f.tint}`}>
                <Icon className="h-4 w-4" />
              </span>
              <p className="text-sm font-semibold">{f.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{f.desc}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
}

export default function WorkspaceIndexPage() {
  return <WorkspacePicker />;
}
