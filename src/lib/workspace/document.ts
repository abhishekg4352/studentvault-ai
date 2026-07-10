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
    mime_type: string;
    size_bytes: number | null;
    created_at: string;
  }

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

  public async load(uuid: string): Promise<WorkspaceDocument | null> {
    console.log("[DIAG] DocumentManager.load() called with uuid:", uuid);
    console.time("[DIAG] DocumentManager.load total");

    if (!uuid || typeof uuid !== "string") {
      console.log("[DIAG] DocumentManager.load: invalid uuid, returning null");
      console.timeEnd("[DIAG] DocumentManager.load total");
      return null;
    }

    console.log("[DIAG] DocumentManager.load: calling cookies()");
    console.time("[DIAG] cookies()");
    let cookieStore;
    try {
      cookieStore = await cookies();
      console.log("[DIAG] DocumentManager.load: cookies() OK");
    } catch (e) {
      console.error("[DIAG] *** CATCH: cookies() threw ***");
      console.error("[DIAG] Exception:", e);
      console.error("[DIAG] Stack:", (e as Error).stack);
      throw e;
    } finally {
      console.timeEnd("[DIAG] cookies()");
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

    console.log("[DIAG] DocumentManager.load: calling supabase.auth.getUser()");
    console.time("[DIAG] auth.getUser()");
    let user: import("@supabase/supabase-js").User | null;
    try {
      const result = await supabase.auth.getUser();
      user = result.data?.user ?? null;
      console.log("[DIAG] DocumentManager.load: getUser() OK, user=", user?.id ?? "null");
    } catch (e) {
      console.error("[DIAG] *** CATCH: auth.getUser() threw ***");
      console.error("[DIAG] Exception:", e);
      console.error("[DIAG] Stack:", (e as Error).stack);
      throw e;
    } finally {
      console.timeEnd("[DIAG] auth.getUser()");
    }

    if (!user) {
      console.log("[DIAG] DocumentManager.load: no user, returning null");
      console.timeEnd("[DIAG] DocumentManager.load total");
      return null;
    }

    const cacheKey = `${user.id}:${uuid}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      console.log("[DIAG] DocumentManager.load: cache HIT, returning cached document");
      console.timeEnd("[DIAG] DocumentManager.load total");
      return cached.document;
    }

    console.log("[DIAG] DocumentManager.load: cache MISS, querying documents table");
    console.time("[DIAG] documents.query");
    let row: DocumentRow | null = null;
    try {
      const result = await supabase
        .from("documents")
        .select("*")
        .eq("id", uuid)
        .single<DocumentRow>();
      row = result.data ?? null;
      if (result.error) {
        console.error("[DIAG] DocumentManager.load: query returned error:", result.error);
      }
      console.log("[DIAG] DocumentManager.load: query done, row=", row?.id ?? "null");
    } catch (e) {
      console.error("[DIAG] *** CATCH: documents query threw ***");
      console.error("[DIAG] Exception:", e);
      console.error("[DIAG] Stack:", (e as Error).stack);
      throw e;
    } finally {
      console.timeEnd("[DIAG] documents.query");
    }

    if (!row) {
      console.log("[DIAG] DocumentManager.load: no row found, returning null");
      console.timeEnd("[DIAG] DocumentManager.load total");
      return null;
    }
    if (row.owner_id !== user.id) {
      console.log("[DIAG] DocumentManager.load: owner_id mismatch, returning null");
      console.timeEnd("[DIAG] DocumentManager.load total");
      return null;
    }

    console.log("[DIAG] DocumentManager.load: row.mime_type =", row.mime_type, ", storage_path =", row.storage_path);
    const filePath = row.storage_path;
    const fileSize = row.size_bytes ?? 0;

    if (!filePath) {
      console.log("[DIAG] DocumentManager.load: no filePath, returning null");
      console.timeEnd("[DIAG] DocumentManager.load total");
      return null;
    }

    console.log("[DIAG] DocumentManager.load: calling supabase.storage.from('vault').download() (reusing existing client)");
    console.time("[DIAG] storage.download");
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
      console.log("[DIAG] DocumentManager.load: storage download OK, buffer.length =", buffer.length);
    } catch (e) {
      console.error("[DIAG] *** CATCH: storage download threw ***");
      console.error("[DIAG] Exception:", e);
      console.error("[DIAG] Stack:", (e as Error).stack);
      throw e;
    } finally {
      console.timeEnd("[DIAG] storage.download");
    }

    let extracted;
    console.log("[DIAG] DocumentManager.load: mime_type switch ->", row.mime_type);
    
    switch (row.mime_type) {
      case "application/pdf":
        console.log("[DIAG] DocumentManager.load: calling extractTextFromPdf()");
        console.time("[DIAG] extractTextFromPdf");
        try {
          extracted = await extractTextFromPdf(buffer);
          console.log("[DIAG] DocumentManager.load: extractTextFromPdf() OK");
        } catch (e) {
          console.error("[DIAG] *** CATCH: extractTextFromPdf() threw ***");
          console.error("[DIAG] Exception:", e);
          console.error("[DIAG] Stack:", (e as Error).stack);
          throw e;
        } finally {
          console.timeEnd("[DIAG] extractTextFromPdf");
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
        console.error("[DIAG] *** THROW: Unsupported file type ***");
        const err = new Error(`Unsupported file type: ${row.mime_type}`);
        console.error("[DIAG] Exception:", err);
        console.error("[DIAG] Stack:", err.stack);
        throw err;
    }

    console.log("[DIAG] DocumentManager.load: building WorkspaceDocument");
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

    console.log("[DIAG] DocumentManager.load: SUCCESS, returning document");
    console.timeEnd("[DIAG] DocumentManager.load total");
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
