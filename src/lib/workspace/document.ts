import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { extractTextFromPdf } from "@/lib/pdf/extract";
import type { CachedDocument, WorkspaceDocument } from "@/types/workspace";
interface DocumentRow {
    id: string;
    owner_id: string;
    title: string;
    storage_path: string | null;
    mime_type: string | null;
    size_bytes: number | null;
    created_at: string;
  }

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_CACHE_SIZE = 50;

export class DocumentManager {
  private static instance: DocumentManager | null = null;
  private cache: Map<string, CachedDocument> = new Map();

  private constructor() {}

  public static get shared(): DocumentManager {
    if (!DocumentManager.instance) {
      DocumentManager.instance = new DocumentManager();
    }
    return DocumentManager.instance;
  }

  private evictStaleEntries(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.cachedAt > CACHE_TTL_MS) {
        this.cache.delete(key);
      }
    }
  }

  private enforceMaxSize(): void {
    if (this.cache.size <= MAX_CACHE_SIZE) return;
    // Remove oldest entries when over limit
    const entries = [...this.cache.entries()].sort(
      ([, a], [, b]) => a.cachedAt - b.cachedAt
    );
    const toDelete = entries.slice(0, this.cache.size - MAX_CACHE_SIZE);
    for (const [key] of toDelete) {
      this.cache.delete(key);
    }
  }

  public async load(uuid: string): Promise<WorkspaceDocument | null> {
    if (!uuid || typeof uuid !== "string") {
      return null;
    }

    let cookieStore;
    try {
      cookieStore = await cookies();
    } catch (e) {
      throw e;
    }

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet: { name: string; value: string; options: { httpOnly?: boolean; maxAge?: number; path?: string; sameSite?: "lax" | "strict" | "none"; secure?: boolean } }[]) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch {
              // no-op
            }
          },
        },
      }
    );

    let user: import("@supabase/supabase-js").User | null;
    try {
      const result = await supabase.auth.getUser();
      user = result.data?.user ?? null;
    } catch (e) {
      throw e;
    }

    if (!user) {
      return null;
    }

    // Evict stale entries before checking cache
    this.evictStaleEntries();

    const cacheKey = `${user.id}:${uuid}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached.document;
    }

    let row: DocumentRow | null = null;
    try {
      const result = await supabase
        .from("documents")
        .select("*")
        .eq("id", uuid)
        .single<DocumentRow>();
      row = result.data ?? null;
    } catch (e) {
      throw e;
    }

    if (!row) {
      return null;
    }
    if (row.owner_id !== user.id) {
      return null;
    }

    const filePath = row.storage_path;
    const fileSize = row.size_bytes ?? 0;

    if (!filePath) {
      return null;
    }

    let buffer: Buffer;
    try {
      const downloadResult = await supabase.storage.from("vault").download(filePath);
      if (downloadResult.error || !downloadResult.data) {
        throw new Error(
          `Failed to download PDF from storage: ${downloadResult.error?.message ?? "unknown error"}`
        );
      }
      const arrayBuffer = await downloadResult.data.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    } catch (e) {
      throw e;
    }

    let extracted;
    
    switch (row.mime_type) {
      case "application/pdf":
        try {
          extracted = await extractTextFromPdf(buffer);
        } catch (e) {
          throw e;
        }
        break;
  
      case "text/plain":
        extracted = {
          text: buffer.toString("utf-8"),
          truncated: false,
          sourceChars: buffer.length,
        };
        break;
  
      case "text/markdown":
        extracted = {
          text: buffer.toString("utf-8"),
          truncated: false,
          sourceChars: buffer.length,
        };
        break;
  
      case "image/jpeg":
      case "image/jpg":
      case "image/png":
      case "image/webp":
        extracted = {
          text:
            "This image has not been processed yet. OCR support will be added soon.",
          truncated: false,
          sourceChars: 0,
        };
        break;
  
      default:
        throw new Error(`Unsupported file type: ${row.mime_type}`);
    }

    const document: WorkspaceDocument = {
      id: row.id,
      userId: row.owner_id,
      name: row.title,
      filePath,
      mimeType: row.mime_type,
      size: fileSize,
      createdAt: row.created_at,
      extractedText: extracted.text,
      sourceChars: extracted.sourceChars,
      truncated: extracted.truncated,
    };

    this.cache.set(cacheKey, { document, cachedAt: Date.now() });
    this.enforceMaxSize();

    return document;
  }

  public clearCache(userId?: string, uuid?: string): void {
    if (userId && uuid) {
      this.cache.delete(`${userId}:${uuid}`);
    } else {
      this.cache.clear();
    }
  }

  public has(userId: string, uuid: string): boolean {
    return this.cache.has(`${userId}:${uuid}`);
  }
}
