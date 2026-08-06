"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ============================================================================
// Client hooks for the AI Learning Workspace v2 panels.
// Each hook loads its resource once and exposes mutate helpers that call the
// matching API route (the server enforces ownership).
// ============================================================================

export interface OutlineSectionDto {
  id: string;
  title: string;
  level: number;
  offset: number;
  children: OutlineSectionDto[];
}

export interface OutlineDto {
  sections: OutlineSectionDto[];
  chapterCount: number;
  wordCount: number;
  estimatedReadingMinutes: number;
}

// ---------------------------------------------------------------------------
// Outline
// ---------------------------------------------------------------------------

export function useDocumentOutline(documentId: string | undefined) {
  const [outline, setOutline] = useState<OutlineDto | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!documentId) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/workspace/${documentId}/outline`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json?.ok) setOutline(json.data as OutlineDto);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  return { outline, loading };
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export interface WorkspaceNoteDto {
  id: string;
  user_id: string;
  document_id: string | null;
  title: string;
  content: string;
  kind: string;
  color: string | null;
  created_at: string;
  updated_at: string;
}

export function useWorkspaceNotes(documentId: string | undefined) {
  const [notes, setNotes] = useState<WorkspaceNoteDto[]>([]);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    if (!documentId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/workspace/${documentId}/notes`);
      const json = (await res.json()) as { ok?: boolean; data?: { notes?: WorkspaceNoteDto[] } };
      if (json.ok && json.data?.notes) setNotes(json.data.notes);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const create = useCallback(
    async (input: { title?: string; content?: string; kind?: string; color?: string | null }) => {
      if (!documentId) return null;
      const res = await fetch(`/api/workspace/${documentId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { note?: WorkspaceNoteDto } };
      if (json.ok && json.data?.note) {
        setNotes((prev) => [json.data!.note!, ...prev]);
        return json.data.note;
      }
      return null;
    },
    [documentId]
  );

  const update = useCallback(
    async (noteId: string, input: Partial<WorkspaceNoteDto>) => {
      if (!documentId) return;
      const res = await fetch(`/api/workspace/${documentId}/notes/${noteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { note?: WorkspaceNoteDto } };
      if (json.ok && json.data?.note) {
        setNotes((prev) => prev.map((n) => (n.id === noteId ? json.data!.note! : n)));
      }
    },
    [documentId]
  );

  const remove = useCallback(
    async (noteId: string) => {
      if (!documentId) return;
      await fetch(`/api/workspace/${documentId}/notes/${noteId}`, { method: "DELETE" });
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    },
    [documentId]
  );

  return { notes, loading, reload, create, update, remove };
}

// ---------------------------------------------------------------------------
// Annotations (highlights / bookmarks)
// ---------------------------------------------------------------------------

export interface AnnotationDto {
  id: string;
  user_id: string;
  document_id: string;
  kind: string;
  start_offset: number | null;
  end_offset: number | null;
  selected_text: string | null;
  note: string | null;
  color: string | null;
  created_at: string;
}

export function useAnnotations(documentId: string | undefined) {
  const [annotations, setAnnotations] = useState<AnnotationDto[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!documentId) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/workspace/${documentId}/annotations`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json?.ok && json.data?.annotations) {
          setAnnotations(json.data.annotations as AnnotationDto[]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  const add = useCallback(
    async (input: {
      kind: "highlight" | "bookmark" | "note";
      startOffset: number;
      endOffset: number;
      selectedText?: string | null;
      note?: string | null;
      color?: string | null;
    }) => {
      if (!documentId) return null;
      const res = await fetch(`/api/workspace/${documentId}/annotations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { annotation?: AnnotationDto } };
      if (json.ok && json.data?.annotation) {
        setAnnotations((prev) => [...prev, json.data!.annotation!]);
        return json.data.annotation;
      }
      return null;
    },
    [documentId]
  );

  const remove = useCallback(
    async (annotationId: string) => {
      if (!documentId) return;
      await fetch(`/api/workspace/${documentId}/annotations/${annotationId}`, {
        method: "DELETE",
      });
      setAnnotations((prev) => prev.filter((a) => a.id !== annotationId));
    },
    [documentId]
  );

  return { annotations, loading, add, remove };
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

export interface ProgressDto {
  pages_read: number;
  time_spent_seconds: number;
  topics_completed: string[] | null;
  quiz_best_score: number | null;
  flashcards_completed: number;
  confidence_score: number;
  reading_speed_wpm: number | null;
  last_position: number | null;
}

export function useWorkspaceProgress(documentId: string | undefined) {
  const [progress, setProgress] = useState<ProgressDto | null>(null);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);

  useEffect(() => {
    if (!documentId) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/workspace/${documentId}/progress`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json?.ok) setProgress(json.data?.progress as ProgressDto | null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  // Track study time while the workspace is open.
  useEffect(() => {
    if (!documentId) return;
    secondsRef.current = 0;
    timerRef.current = setInterval(() => {
      secondsRef.current += 1;
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [documentId]);

  // The API route accepts camelCase fields; ProgressDto is the display shape.
  const save = useCallback(
    async (input: Partial<ProgressDto> | Record<string, unknown>) => {
      if (!documentId) return;
      const res = await fetch(`/api/workspace/${documentId}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { progress?: ProgressDto } };
      if (json.ok && json.data?.progress) setProgress(json.data.progress);
    },
    [documentId]
  );

  const flushTime = useCallback(() => {
    if (!documentId || secondsRef.current < 30) return;
    void save({ timeSpentSeconds: secondsRef.current });
    secondsRef.current = 0;
  }, [documentId, save]);

  return { progress, loading, save, flushTime };
}

// ---------------------------------------------------------------------------
// Mind map
// ---------------------------------------------------------------------------

export interface MindMapNodeDto {
  id: string;
  label: string;
  level: string;
  children: MindMapNodeDto[];
  actions: Record<string, boolean>;
}

export interface MindMapDto {
  root: MindMapNodeDto;
  nodeCount: number;
  generatedAt: string;
  source: string;
}

export function useMindMap(documentId: string | undefined) {
  const [mindMap, setMindMap] = useState<MindMapDto | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!documentId) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/workspace/${documentId}/mindmap`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json?.ok) setMindMap(json.data as MindMapDto);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  return { mindMap, loading };
}

// ---------------------------------------------------------------------------
// Comments (collaboration)
// ---------------------------------------------------------------------------

export interface CommentDto {
  id: string;
  user_id: string;
  document_id: string | null;
  session_id: string | null;
  parent_id: string | null;
  content: string;
  anchor_text: string | null;
  created_at: string;
}

export function useComments(documentId: string | undefined) {
  const [comments, setComments] = useState<CommentDto[]>([]);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    if (!documentId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/workspace/${documentId}/comments`);
      const json = (await res.json()) as { ok?: boolean; data?: { comments?: CommentDto[] } };
      if (json.ok && json.data?.comments) setComments(json.data.comments);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const post = useCallback(
    async (input: { content: string; parentId?: string | null; anchorText?: string | null }) => {
      if (!documentId) return null;
      const res = await fetch(`/api/workspace/${documentId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { comment?: CommentDto } };
      if (json.ok && json.data?.comment) {
        setComments((prev) => [...prev, json.data!.comment!]);
        return json.data.comment;
      }
      return null;
    },
    [documentId]
  );

  const remove = useCallback(
    async (commentId: string) => {
      if (!documentId) return;
      await fetch(`/api/workspace/${documentId}/comments/${commentId}`, { method: "DELETE" });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    },
    [documentId]
  );

  return { comments, loading, reload, post, remove };
}

// ---------------------------------------------------------------------------
// Multi-document sessions
// ---------------------------------------------------------------------------

export interface SessionDto {
  id: string;
  user_id: string;
  title: string;
  document_ids: string[] | null;
  active_document_id: string | null;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export function useSessions() {
  const [sessions, setSessions] = useState<SessionDto[]>([]);

  const reload = useCallback(async () => {
    const res = await fetch("/api/workspace/sessions");
    const json = (await res.json()) as { ok?: boolean; data?: { sessions?: SessionDto[] } };
    if (json.ok && json.data?.sessions) setSessions(json.data.sessions);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { sessions, reload };
}
