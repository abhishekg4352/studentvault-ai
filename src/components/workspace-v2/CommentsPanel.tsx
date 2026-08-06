"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useComments } from "@/lib/workspace-v2/hooks";
import { createClient } from "@/lib/supabase/client";

// ============================================================================
// CommentsPanel — real-time collaboration discussion. Posts are persisted via
// the API; new comments arrive live through a Supabase Realtime channel on the
// workspace_comments table (filtered to this document).
// ============================================================================

interface CommentsPanelProps {
  documentId: string;
}

export function CommentsPanel({ documentId }: CommentsPanelProps) {
  const { comments, loading, reload, post, remove } = useComments(documentId);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");

  // Real-time subscription: re-fetch the thread whenever someone posts.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`workspace-comments-${documentId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "workspace_comments", filter: `document_id=eq.${documentId}` },
        () => {
          void reload();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [documentId, reload]);

  const topLevel = comments.filter((c) => !c.parent_id);
  const repliesOf = (parentId: string) => comments.filter((c) => c.parent_id === parentId);

  async function handlePost() {
    if (!draft.trim()) return;
    await post({ content: draft });
    setDraft("");
  }

  async function handleReply(parentId: string) {
    if (!replyDraft.trim()) return;
    await post({ content: replyDraft, parentId });
    setReplyDraft("");
    setReplyTo(null);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border/50 px-4 py-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/10">
          <Users className="h-4 w-4 text-sky-500" />
        </div>
        <div>
          <h2 className="text-sm font-semibold">Discussion</h2>
          <p className="text-[11px] text-muted-foreground">
            Live comments & collaboration · {comments.length}
          </p>
        </div>
      </div>

      {/* Composer */}
      <div className="border-b border-border/50 p-3">
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask a question or start a discussion about this document…"
          rows={2}
          className="resize-none text-sm"
        />
        <div className="mt-2 flex justify-end">
          <Button size="sm" onClick={handlePost} disabled={!draft.trim()}>
            <Send className="mr-1.5 h-3.5 w-3.5" />
            Post
          </Button>
        </div>
      </div>

      {/* Threads */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 scrollbar-thin">
        {loading && comments.length === 0 && (
          <div className="space-y-2">
            {[0, 1].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        )}

        {!loading && comments.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <MessageSquare className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              No discussions yet. Start the conversation!
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {topLevel.map((comment) => (
            <motion.div
              key={comment.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
              <div className="rounded-2xl border border-border/60 bg-card/50 p-3">
                <div className="mb-1 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                    {comment.user_id.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {new Date(comment.created_at).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(comment.id)}
                    className="ml-auto rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive [.group:hover_&]:opacity-100"
                    aria-label="Delete comment"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                {comment.anchor_text && (
                  <p className="mb-1.5 rounded-lg bg-yellow-300/15 px-2 py-1 text-[11px] italic text-muted-foreground">
                    “{comment.anchor_text.slice(0, 90)}”
                  </p>
                )}
                <p className="text-sm leading-relaxed">{comment.content}</p>
                <button
                  type="button"
                  onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                  className="mt-1 text-[11px] font-medium text-primary hover:underline"
                >
                  {replyTo === comment.id ? "Cancel reply" : "Reply"}
                </button>
              </div>

              {/* Replies */}
              <div className="ml-6 space-y-2 border-l-2 border-border/40 pl-3">
                {repliesOf(comment.id).map((reply) => (
                  <div key={reply.id} className="rounded-2xl bg-muted/40 p-3">
                    <p className="text-sm leading-relaxed">{reply.content}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {new Date(reply.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}

                {replyTo === comment.id && (
                  <div className="flex items-end gap-2">
                    <Textarea
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Write a reply…"
                      rows={1}
                      className="min-h-[36px] resize-none text-sm"
                    />
                    <Button size="sm" onClick={() => handleReply(comment.id)} disabled={!replyDraft.trim()}>
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
