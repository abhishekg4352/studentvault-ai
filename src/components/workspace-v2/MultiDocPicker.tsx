"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  FileText,
  Layers,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PRODUCT_LIMITS } from "@/config/product-limits";

// ============================================================================
// MultiDocPicker — lets the student open several documents side by side
// (notes + lab manual + PYQs + formula sheet). Selected documents become the
// context for the multi-document AI chat.
// ============================================================================

export interface MultiDocOption {
  id: string;
  title: string;
  type: string;
}

interface MultiDocPickerProps {
  currentDocumentId: string;
  selected: string[];
  onToggle: (documentId: string) => void;
  onLoadMore?: () => void;
}

interface DocRow {
  id: string;
  title: string;
  type: string | null;
  course: string | null;
}

export function MultiDocPicker({ currentDocumentId, selected, onToggle }: MultiDocPickerProps) {
  const [open, setOpen] = useState(false);
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || docs.length > 0) return;
    setLoading(true);
    fetch("/api/vault/documents")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const rows = (json?.data?.documents ?? json?.documents ?? []) as DocRow[];
        setDocs(rows.filter((d) => d.id !== currentDocumentId).slice(0, 40));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open, docs.length, currentDocumentId]);

  const options: MultiDocOption[] = docs.map((d) => ({
    id: d.id,
    title: d.title,
    type: d.type ?? d.course ?? "document",
  }));

  return (
    <div className="relative">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "gap-1.5 rounded-lg border-border/50",
          selected.length > 0 && "border-primary/40 bg-primary/5 text-primary"
        )}
      >
        <Layers className="h-3.5 w-3.5" />
        Multi-doc
        {selected.length > 0 && (
          <span className="rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
            {selected.length}
          </span>
        )}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-border/60 bg-card/95 shadow-2xl shadow-black/10 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-border/50 px-3 py-2.5">
              <p className="text-xs font-semibold">Open documents together</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto p-2 scrollbar-thin">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading documents…
                </div>
              ) : options.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                  No other documents in your vault yet. Upload more to combine them!
                </p>
              ) : (
                options.map((opt) => {
                  const isSelected = selected.includes(opt.id);
                  // Every selected document is concatenated into one prompt, so
                  // the server caps the count. Disable further selection at the
                  // limit rather than letting the request fail with a 400.
                  const atLimit =
                    !isSelected && selected.length >= PRODUCT_LIMITS.multiDocumentChat.maxDocuments;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onToggle(opt.id)}
                      disabled={atLimit}
                      title={
                        atLimit
                          ? `You can combine up to ${PRODUCT_LIMITS.multiDocumentChat.maxDocuments} documents at once.`
                          : undefined
                      }
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                        isSelected ? "bg-primary/10" : "hover:bg-muted/60",
                        atLimit && "cursor-not-allowed opacity-40 hover:bg-transparent"
                      )}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <FileText className="h-3.5 w-3.5 text-primary" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium">{opt.title}</span>
                        <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">
                          {opt.type}
                        </span>
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="border-t border-border/50 p-2">
              <p className="px-2 py-1 text-[10px] text-muted-foreground">
                {selected.length >= PRODUCT_LIMITS.multiDocumentChat.maxDocuments
                  ? `Maximum ${PRODUCT_LIMITS.multiDocumentChat.maxDocuments} documents selected.`
                  : "The AI answers using all selected documents together."}
              </p>
              <Button
                type="button"
                size="sm"
                className="w-full"
                onClick={() => setOpen(false)}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Done
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
