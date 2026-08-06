"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bookmark,
  ChevronLeft,
  Download,
  FileStack,
  FolderOpen,
  FolderPlus,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  deleteFolder,
  deleteForeverItem,
  deletePaper,
  deleteSavedPaper,
  emptyTrash,
  incrementDownload,
  restoreTrashedItem,
} from "@/app/(app)/papers/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { PreviousPaper } from "@/lib/supabase/types";
import type { SavedPaper, TrashItem } from "@/types/papers";
import { PaperUploadForm } from "./paper-upload-form";
import { GeneratePanel } from "./generate-panel";
import { PaperResult } from "./paper-result";

type PaperRow = PreviousPaper & { deleted_at: string | null };

interface PapersHubProps {
  papers: PreviousPaper[];
  savedPapers: SavedPaper[];
  trashPapers: PreviousPaper[];
  trashSaved: SavedPaper[];
}

function daysLeft(deletedAt: string): number {
  const elapsed = (Date.now() - new Date(deletedAt).getTime()) / 86400000;
  return Math.max(0, 7 - Math.floor(elapsed));
}

export function PapersHub({
  papers,
  savedPapers,
  trashPapers,
  trashSaved,
}: PapersHubProps) {
  const router = useRouter();
  const [items, setItems] = useState(papers);
  const [savedItems, setSavedItems] = useState(savedPapers);
  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);
  const [view, setView] = useState<"folders" | "folder" | "trash">("folders");
  const [activeSubject, setActiveSubject] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [panel, setPanel] = useState<"test" | "exam" | null>(null);
  const [viewingSaved, setViewingSaved] = useState<SavedPaper | null>(null);
  const [deleteStep, setDeleteStep] = useState<1 | 2 | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<{
    subject: string;
    count: number;
  } | null>(null);

  // Sync with the server page after uploads/deletes so new data shows up
  // without a full page reload.
  useEffect(() => {
    setItems(papers);
  }, [papers]);

  useEffect(() => {
    setSavedItems(savedPapers);
  }, [savedPapers]);

  useEffect(() => {
    const asPapers: TrashItem[] = (trashPapers as PaperRow[]).map((p) => ({
      kind: "paper",
      id: p.id,
      subject: p.subject,
      title: p.title,
      deletedAt: p.deleted_at ?? new Date().toISOString(),
      meta: `${p.exam_type.charAt(0).toUpperCase() + p.exam_type.slice(1)}${
        p.year ? ` · ${p.year}` : ""
      }`,
    }));
    const asSaved: TrashItem[] = trashSaved.map((s) => ({
      kind: "saved",
      id: s.id,
      subject: s.subject,
      title: s.title,
      deletedAt: s.deleted_at ?? new Date().toISOString(),
      meta: `${s.mode === "exam" ? "Exam" : "Test"} · ${s.content.questions.length} questions`,
    }));
    setTrashItems(
      [...asPapers, ...asSaved].sort((a, b) =>
        b.deletedAt.localeCompare(a.deletedAt)
      )
    );
  }, [trashPapers, trashSaved]);

  const subjects = useMemo(() => {
    const map = new Map<string, PreviousPaper[]>();
    for (const p of items) {
      const arr = map.get(p.subject) ?? [];
      arr.push(p);
      map.set(p.subject, arr);
    }
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [items]);

  const folderPapers = useMemo(
    () => items.filter((p) => p.subject === activeSubject),
    [items, activeSubject]
  );

  const subjectSaved = useMemo(
    () => savedItems.filter((s) => s.subject === activeSubject),
    [savedItems, activeSubject]
  );

  const filtered = useMemo(() => {
    if (!search) return folderPapers;
    const q = search.toLowerCase();
    return folderPapers.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.course_code?.toLowerCase().includes(q) ||
        p.exam_type.toLowerCase().includes(q)
    );
  }, [folderPapers, search]);

  function openFolder(subject: string) {
    setActiveSubject(subject);
    setView("folder");
    setShowUpload(false);
    setPanel(null);
  }

  async function handleDownload(paper: PreviousPaper) {
    if (!paper.storage_path) return;
    const supabase = createClient();
    const { data } = await supabase.storage
      .from("papers")
      .createSignedUrl(paper.storage_path, 3600);
    if (data?.signedUrl) {
      await incrementDownload(paper.id);
      window.open(data.signedUrl, "_blank");
    }
  }

  async function handleDelete(paper: PreviousPaper) {
    if (
      !confirm(
        `Move "${paper.title}" to Trash? You can restore it within 7 days.`
      )
    )
      return;
    const result = await deletePaper(paper.id);
    if (!result?.error) {
      setItems((prev) => prev.filter((p) => p.id !== paper.id));
    }
  }

  async function handleDeleteSaved(saved: SavedPaper) {
    if (
      !confirm(
        `Move "${saved.title}" to Trash? You can restore it within 7 days.`
      )
    )
      return;
    const result = await deleteSavedPaper(saved.id);
    if (!result?.error) {
      setSavedItems((prev) => prev.filter((s) => s.id !== saved.id));
      if (viewingSaved?.id === saved.id) setViewingSaved(null);
    }
  }

  // ------------------------------------------------------------------
  // Folder deletion (two-step confirmation)
  // ------------------------------------------------------------------
  function startFolderDelete(subject: string, count: number) {
    setFolderToDelete({ subject, count });
    setDeleteStep(1);
  }

  function cancelFolderDelete() {
    setFolderToDelete(null);
    setDeleteStep(null);
  }

  async function confirmFolderDelete() {
    if (!folderToDelete) return;
    const subject = folderToDelete.subject;
    const result = await deleteFolder(subject);
    if (!result?.error) {
      setItems((prev) => prev.filter((p) => p.subject !== subject));
      setSavedItems((prev) => prev.filter((s) => s.subject !== subject));
      if (activeSubject === subject) {
        setView("folders");
        setActiveSubject(null);
      }
    }
    cancelFolderDelete();
    router.refresh();
  }

  // ------------------------------------------------------------------
  // Trash actions
  // ------------------------------------------------------------------
  async function handleRestore(item: TrashItem) {
    const result = await restoreTrashedItem(item.id, item.kind);
    if (!result?.error) {
      setTrashItems((prev) =>
        prev.filter((t) => !(t.id === item.id && t.kind === item.kind))
      );
      router.refresh();
    }
  }

  async function handleDeleteForever(item: TrashItem) {
    if (
      !confirm(
        `Permanently delete "${item.title}"? This cannot be undone.`
      )
    )
      return;
    const result = await deleteForeverItem(item.id, item.kind);
    if (!result?.error) {
      setTrashItems((prev) =>
        prev.filter((t) => !(t.id === item.id && t.kind === item.kind))
      );
    }
  }

  async function handleEmptyTrash() {
    if (
      !confirm(
        `Empty the Trash? ${trashItems.length} item(s) will be permanently deleted.`
      )
    )
      return;
    const result = await emptyTrash();
    if (!result?.error) setTrashItems([]);
  }

  // ------------------------------------------------------------------
  // Trash view
  // ------------------------------------------------------------------
  if (view === "trash") {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView("folders")}
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Trash2 className="h-5 w-5 text-destructive" />
            <h2 className="text-xl font-bold">Trash</h2>
            <Badge variant="secondary">{trashItems.length} items</Badge>
          </div>
          {trashItems.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="ml-auto"
              onClick={handleEmptyTrash}
            >
              <Trash2 className="h-4 w-4" />
              Empty trash
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Deleted folders and papers are kept here for{" "}
          <span className="font-medium">7 days</span>, then removed forever.
        </p>

        {trashItems.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <Trash2 className="mb-4 h-10 w-10 text-muted-foreground" />
              <h3 className="font-medium">Trash is empty</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Deleted folders and papers will appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {trashItems.map((item) => {
              const left = daysLeft(item.deletedAt);
              return (
                <Card key={`${item.kind}-${item.id}`}>
                  <CardContent className="flex items-center gap-3 p-4">
                    {item.kind === "paper" ? (
                      <FileStack className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <Bookmark className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate font-medium">{item.title}</h4>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                          {item.subject}
                        </Badge>
                        {item.meta}
                        <span className="text-muted-foreground/70">
                          · {left > 0 ? `expires in ${left}d` : "expires today"}
                        </span>
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRestore(item)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteForever(item)}
                      aria-label="Delete forever"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Folder grid (home view)
  // ------------------------------------------------------------------
  if (view === "folders") {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">
            Subject folders
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView("trash")}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            Trash
            {trashItems.length > 0 && (
              <Badge variant="secondary">{trashItems.length}</Badge>
            )}
          </Button>
        </div>

        {subjects.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <FolderOpen className="mb-4 h-12 w-12 text-muted-foreground" />
              <h3 className="text-lg font-medium">No subject folders yet</h3>
              <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                Create your first folder by uploading a previous-year paper
                below. Then generate tests and exams from them.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map(([subject, subjectPapers]) => {
              const years = subjectPapers
                .map((p) => p.year)
                .filter((y): y is number => y != null);
              return (
                <motion.div
                  key={subject}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="group relative flex flex-col items-start gap-3 rounded-2xl border border-border/50 bg-background/40 p-5 text-left backdrop-blur-md transition-all hover:border-primary/40 hover:bg-background/70 hover:shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => openFolder(subject)}
                    aria-label={`Open folder ${subject}`}
                    className="absolute inset-0 rounded-2xl"
                  />
                  <div className="relative flex w-full items-start justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-110">
                      <FolderOpen className="h-5 w-5" />
                    </span>
                    <div className="flex items-center gap-1">
                      <Badge variant="secondary">
                        {subjectPapers.length}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          startFolderDelete(subject, subjectPapers.length)
                        }
                        aria-label={`Delete folder ${subject}`}
                        className="relative z-10 h-7 w-7 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="relative">
                    <h3 className="font-semibold">{subject}</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {subjectPapers.length} paper
                      {subjectPapers.length === 1 ? "" : "s"}
                      {years.length > 0 &&
                        ` · ${Math.min(...years)}–${Math.max(...years)}`}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <Card className="border-dashed">
          <CardContent className="p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Plus className="h-4 w-4" />
              {showUpload ? "Upload to a subject folder" : "Add papers"}
            </div>
            {showUpload ? (
              <PaperUploadForm />
            ) : (
              <Button onClick={() => setShowUpload(true)}>
                <FolderPlus className="h-4 w-4" />
                Upload previous-year paper
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Folder detail view
  // ------------------------------------------------------------------
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setView("folders");
            setActiveSubject(null);
          }}
        >
          <ChevronLeft className="h-4 w-4" />
          All folders
        </Button>
        <div className="flex items-center gap-2">
          <FolderOpen className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-bold">{activeSubject}</h2>
          <Badge variant="secondary">{folderPapers.length} papers</Badge>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => setPanel(panel === "test" ? null : "test")}
          variant={panel === "test" ? "default" : "outline"}
          disabled={folderPapers.length === 0}
        >
          <Sparkles className="h-4 w-4" />
          Generate Test
        </Button>
        <Button
          onClick={() => setPanel(panel === "exam" ? null : "exam")}
          variant={panel === "exam" ? "default" : "outline"}
          disabled={folderPapers.length === 0}
        >
          <FileStack className="h-4 w-4" />
          Generate Exam
        </Button>
        <Button
          variant="ghost"
          onClick={() => setShowUpload((s) => !s)}
          className="ml-auto"
        >
          {showUpload ? (
            <ChevronLeft className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {showUpload ? "Close" : "Add paper"}
        </Button>
      </div>

      <AnimatePresence>
        {panel && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <GeneratePanel
              subject={activeSubject ?? ""}
              paperCount={folderPapers.length}
              mode={panel}
              onClose={() => setPanel(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {showUpload && (
        <Card className="border-dashed">
          <CardContent className="p-5">
            <PaperUploadForm subject={activeSubject} />
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Bookmark className="h-4 w-4" />
          Saved papers
          <Badge variant="secondary">{subjectSaved.length}</Badge>
        </div>
        {subjectSaved.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Nothing saved yet — generate a test or exam above and hit Save to
            keep it here.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {subjectSaved.map((saved) => (
              <Card key={saved.id}>
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-medium">{saved.title}</h4>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {saved.mode === "exam" ? "Exam" : "Test"} ·{" "}
                      {saved.content.questions.length} questions ·{" "}
                      {saved.content.totalMarks} marks ·{" "}
                      {new Date(saved.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setViewingSaved(saved)}
                  >
                    Open
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDeleteSaved(saved)}
                    aria-label="Move saved paper to trash"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        {folderPapers.length > 0 && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search papers in this folder…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        )}

        {filtered.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <FileStack className="mb-3 h-10 w-10 text-muted-foreground" />
              <h3 className="font-medium">No papers here yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {search
                  ? "No matches for your search"
                  : "Upload a previous-year paper to this folder to start generating."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((paper) => (
              <motion.div key={paper.id} layout>
                <Card className="h-full transition-colors hover:bg-background/60">
                  <CardContent className="flex h-full flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-medium">{paper.title}</h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {paper.exam_type.charAt(0).toUpperCase() +
                            paper.exam_type.slice(1)}
                          {paper.year ? ` · ${paper.year}` : ""}
                          {paper.semester ? ` · ${paper.semester}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="mt-auto flex items-center gap-2 pt-3">
                      <Button size="sm" onClick={() => handleDownload(paper)}>
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(paper)}
                        aria-label="Move paper to trash"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={!!viewingSaved}
        onOpenChange={(open) => !open && setViewingSaved(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{viewingSaved?.title}</DialogTitle>
            <DialogDescription>
              {viewingSaved?.mode === "exam" ? "Exam" : "Test"} ·{" "}
              {activeSubject} · saved{" "}
              {viewingSaved
                ? new Date(viewingSaved.created_at).toLocaleDateString()
                : ""}
            </DialogDescription>
          </DialogHeader>
          {viewingSaved && (
            <PaperResult
              paper={viewingSaved.content}
              footer={
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteSaved(viewingSaved)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Move to Trash
                </Button>
              }
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Two-step folder delete confirmation */}
      <AlertDialog
        open={deleteStep !== null}
        onOpenChange={(open) => !open && cancelFolderDelete()}
      >
        <AlertDialogContent>
          {deleteStep === 1 ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Delete folder “{folderToDelete?.subject}”?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  The folder and its {folderToDelete?.count}{" "}
                  paper{folderToDelete?.count === 1 ? "" : "s"} will be moved
                  to Trash, where you can restore them for 7 days.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <Button variant="outline" onClick={() => setDeleteStep(2)}>
                  Continue
                </Button>
              </AlertDialogFooter>
            </>
          ) : (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  Once moved to Trash, the folder can be restored within 7
                  days. After that it will be permanently deleted.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <Button variant="outline" onClick={() => setDeleteStep(1)}>
                  Go back
                </Button>
                <AlertDialogAction
                  className="bg-destructive text-white hover:bg-destructive/90"
                  onClick={confirmFolderDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete folder
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
