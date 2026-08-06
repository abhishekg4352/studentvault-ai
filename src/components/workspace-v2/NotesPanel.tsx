"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  FilePlus2,
  Pin,
  PinOff,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useWorkspaceNotes, type WorkspaceNoteDto } from "@/lib/workspace-v2/hooks";
import { cn } from "@/lib/utils";

// ============================================================================
// NotesPanel — persistent smart notes for the workspace. Supports personal
// notes, AI-generated notes (kind=ai), pinned notes and markdown content.
// ============================================================================

interface NotesPanelProps {
  documentId: string;
}

const NOTE_COLORS = [null, "#fef3c7", "#dbeafe", "#dcfce7", "#fce7f3"];

export function NotesPanel({ documentId }: NotesPanelProps) {
  const { notes, create, update, remove } = useWorkspaceNotes(documentId);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  const pinned = notes.filter((n) => n.kind === "pinned" || n.color === "#fef3c7");
  const rest = notes.filter((n) => !pinned.includes(n));

  async function handleCreate() {
    if (!content.trim() && !title.trim()) return;
    setSaving(true);
    await create({
      title: title.trim() || "Untitled note",
      content: content.trim(),
      kind: "personal",
      color: selectedColor,
    });
    setTitle("");
    setContent("");
    setSelectedColor(null);
    setShowNew(false);
    setSaving(false);
  }

  async function handleTogglePin(note: WorkspaceNoteDto) {
    const isPinned = note.kind === "pinned";
    await update(note.id, { kind: isPinned ? "personal" : "pinned" });
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border/50 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">Smart Notes</h2>
          <p className="text-[11px] text-muted-foreground">
            Personal, pinned & AI notes · {notes.length}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowNew((s) => !s)}>
          <FilePlus2 className="mr-1.5 h-3.5 w-3.5" />
          New note
        </Button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4 scrollbar-thin">
        {/* New note composer */}
        <AnimatePresence>
          {showNew && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div
                className="space-y-2 rounded-2xl border border-border/60 p-3 shadow-sm"
                style={{ backgroundColor: selectedColor ?? undefined }}
              >
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Note title"
                  className="border-0 bg-transparent font-medium shadow-none focus-visible:ring-0"
                />
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your note… (markdown supported)"
                  rows={4}
                  className="resize-none border-0 bg-transparent text-sm shadow-none focus-visible:ring-0"
                />
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    {NOTE_COLORS.map((c, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={cn(
                          "h-5 w-5 rounded-full border border-border/60 transition-transform",
                          selectedColor === c && "scale-110 ring-2 ring-primary/40"
                        )}
                        style={{ backgroundColor: c ?? "#f8fafc" }}
                        aria-label={`Color ${i}`}
                      />
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => setShowNew(false)}>
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleCreate} disabled={saving}>
                      <Check className="mr-1 h-3.5 w-3.5" />
                      Save
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {notes.length === 0 && !showNew && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="rounded-full bg-primary/10 p-3">
              <Wand2 className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">No notes yet</p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Create your own notes, or select text in the document and ask AI to generate notes for you.
              </p>
            </div>
          </div>
        )}

        {/* Pinned first */}
        {pinned.map((note) => (
          <NoteCard key={note.id} note={note} onPin={handleTogglePin} onDelete={remove} onUpdate={update} />
        ))}
        {rest.map((note) => (
          <NoteCard key={note.id} note={note} onPin={handleTogglePin} onDelete={remove} onUpdate={update} />
        ))}
      </div>
    </div>
  );
}

function NoteCard({
  note,
  onPin,
  onDelete,
  onUpdate,
}: {
  note: WorkspaceNoteDto;
  onPin: (n: WorkspaceNoteDto) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, input: Partial<WorkspaceNoteDto>) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content);
  const isPinned = note.kind === "pinned";
  const isAi = note.kind === "ai";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="group rounded-2xl border border-border/60 bg-card/50 p-3 shadow-sm backdrop-blur-sm transition-all hover:border-primary/25"
      style={{ backgroundColor: note.color ?? undefined }}
    >
      <div className="mb-1.5 flex items-center gap-1.5">
        {isAi && <Sparkles className="h-3.5 w-3.5 text-violet-500" />}
        {isPinned && <Pin className="h-3.5 w-3.5 text-amber-500" />}
        <p className="flex-1 truncate text-sm font-semibold">{note.title}</p>
        <button
          type="button"
          onClick={() => onPin(note)}
          className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100"
          aria-label={isPinned ? "Unpin" : "Pin"}
        >
          {isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => onDelete(note.id)}
          className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
          aria-label="Delete note"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {editing ? (
        <div className="space-y-1.5">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            className="resize-none text-xs"
          />
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                void onUpdate(note.id, { content: draft });
                setEditing(false);
              }}
            >
              Save
            </Button>
          </div>
        </div>
      ) : (
        <p
          className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground"
          onDoubleClick={() => {
            setDraft(note.content);
            setEditing(true);
          }}
        >
          {note.content || <span className="italic">Empty note — double-click to edit.</span>}
        </p>
      )}
    </motion.div>
  );
}
