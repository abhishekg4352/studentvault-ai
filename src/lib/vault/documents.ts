import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { OwnedDocument } from "@/lib/vault/ownership";
import {
  preserveExtension,
  validateDocumentName,
} from "@/lib/vault/validation";
import { recordVaultAudit } from "@/lib/vault/audit";

export const VAULT_STORAGE_BUCKET = "vault";

export interface FetchDocumentsResult {
  ok: boolean;
  documents: OwnedDocument[];
  error?: string;
}

export async function fetchOwnedDocuments(): Promise<FetchDocumentsResult> {
  const cookieStore = await cookies();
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: true, documents: [] };


  const { data, error } = await supabase
  .from("documents")
  .select("*")
  .eq("owner_id", user.id)
  .order("created_at", { ascending: false });
    console.log("Vault Query:", { data, error, userId: user.id });

  if (error) {
    return { ok: false, documents: [], error: "Failed to load documents" };
  }

  return { ok: true, documents: data ?? [] };
}

export interface RenameDocumentInput {
  documentId: string;
  userId: string;
  rawName: unknown;
}

export interface RenameDocumentResult {
  ok: boolean;
  document?: OwnedDocument;
  error?: string;
}

export async function renameDocument(
  input: RenameDocumentInput
): Promise<RenameDocumentResult> {
  const cookieStore = await cookies();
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

  const { data: existing, error: loadError } = await supabase
    .from("documents")
    .select("*")
    .eq("id", input.documentId)
    .eq("owner_id", input.userId)
    .maybeSingle<OwnedDocument>();

  if (loadError) {
    return { ok: false, error: "Failed to load document" };
  }
  if (!existing) {
    return { ok: false, error: "Document not found" };
  }

  const validation = validateDocumentName(input.rawName);
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  const finalName = preserveExtension({
    previousName: existing.title,
    newBaseName: validation.trimmed,
  });

  const { data, error } = await supabase
    .from("documents")
    .update({ title: finalName })
    .eq("id", existing.id)
    .eq("owner_id", input.userId)
    .select("*")
    .single<OwnedDocument>();

  if (error || !data) {
    return { ok: false, error: "Failed to rename document" };
  }

  recordVaultAudit({
    userId: input.userId,
    documentId: existing.id,
    action: "rename",
    timestamp: new Date().toISOString(),
    metadata: { from: existing.title, to: data.title },
  });

  return { ok: true, document: data };
}

export interface ToggleStarInput {
  documentId: string;
  userId: string;
  desiredState?: boolean;
}

export interface ToggleStarResult {
  ok: boolean;
  is_starred?: boolean;
  error?: string;
}

export async function toggleStar(
  input: ToggleStarInput
): Promise<ToggleStarResult> {
  const cookieStore = await cookies();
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

  const { data: existing, error: loadError } = await supabase
    .from("documents")
    .select("id, is_starred")
    .eq("id", input.documentId)
    .eq("owner_id", input.userId)
    .maybeSingle<{ id: string; is_starred: boolean }>();

  if (loadError) return { ok: false, error: "Failed to load document" };
  if (!existing) return { ok: false, error: "Document not found" };

  const next =
    typeof input.desiredState === "boolean"
      ? input.desiredState
      : !existing.is_starred;

  const { data, error } = await supabase
    .from("documents")
    .update({ is_starred: next })
    .eq("id", existing.id)
    .eq("owner_id", input.userId)
    .select("is_starred")
    .single<{ is_starred: boolean }>();

  if (error || !data) {
    return { ok: false, error: "Failed to update star state" };
  }

  recordVaultAudit({
    userId: input.userId,
    documentId: existing.id,
    action: "star",
    timestamp: new Date().toISOString(),
    metadata: { is_starred: data.is_starred },
  });

  return { ok: true, is_starred: data.is_starred };
}

export interface SoftDeleteDocumentInput {
  documentId: string;
  userId: string;
}

export interface SoftDeleteDocumentResult {
  ok: boolean;
  deleted?: { id: string };
  error?: string;
}

export async function softDeleteDocument(
  input: SoftDeleteDocumentInput
): Promise<SoftDeleteDocumentResult> {
  const cookieStore = await cookies();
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

  const { data: existing, error: loadError } = await supabase
    .from("documents")
    .select("id")
    .eq("id", input.documentId)
    .eq("owner_id", input.userId)
    .maybeSingle<{ id: string }>();

  if (loadError) return { ok: false, error: "Failed to load document" };
  if (!existing) return { ok: false, error: "Document not found" };

  const { data, error } = await supabase
    .from("documents")
    .delete()
    .eq("id", existing.id)
    .eq("owner_id", input.userId)
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return { ok: false, error: "Failed to delete document" };
  }

  recordVaultAudit({
    userId: input.userId,
    documentId: existing.id,
    action: "delete",
    timestamp: new Date().toISOString(),
    metadata: { hard: true },
  });

  return { ok: true, deleted: { id: data.id } };
}

export interface DownloadDocumentInput {
  documentId: string;
  userId: string;
}

export interface DownloadDocumentResult {
  ok: boolean;
  body?: ArrayBuffer;
  filename?: string;
  mimeType?: string;
  error?: string;
}

export async function downloadDocument(
  input: DownloadDocumentInput
): Promise<DownloadDocumentResult> {
  const cookieStore = await cookies();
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

  const { data: existing, error: loadError } = await supabase
    .from("documents")
    .select("storage_path, title, mime_type")
    .eq("id", input.documentId)
    .eq("owner_id", input.userId)
    .maybeSingle<{
      storage_path: string;
      title: string;
      mime_type: string;
    }>();

  if (loadError) return { ok: false, error: "Failed to load document" };
  if (!existing) return { ok: false, error: "Document not found" };
  if (!existing.storage_path) return { ok: false, error: "Document file not found" };

  const { data, error } = await supabase.storage
    .from(VAULT_STORAGE_BUCKET)
    .download(existing.storage_path);

  if (error || !data) {
    return { ok: false, error: "Failed to download document" };
  }

  const body = await data.arrayBuffer();

  recordVaultAudit({
    userId: input.userId,
    documentId: input.documentId,
    action: "download",
    timestamp: new Date().toISOString(),
    metadata: { bytes: body.byteLength },
  });

  return {
    ok: true,
    body,
    filename: existing.title,
    mimeType: existing.mime_type,
  };
}
