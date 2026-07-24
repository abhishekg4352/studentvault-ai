import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export interface OwnedDocument {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  file_type: string;
  file_path: string | null;
  mime_type: string | null;
  file_size: number | null;
  storage_provider: string | null;
  course: string | null;
  is_starred: boolean;
  deleted_at: string | null;
  deleted_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface VaultAuthFailure {
  ok: false;
  status: number;
  error: string;
}

export interface VaultAuthSuccess {
  ok: true;
  supabase: ReturnType<typeof createServerClient>;
  userId: string;
}

export type VaultAuthResult = VaultAuthSuccess | VaultAuthFailure;

export interface OwnershipResult {
  ok: true;
  document: OwnedDocument;
}

export type OwnershipCheckResult = OwnershipResult | VaultAuthFailure;

export async function authenticateVaultRequest(): Promise<VaultAuthResult> {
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

  if (!user) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  return { ok: true, supabase, userId: user.id };
}

export async function assertDocumentOwner(
  documentId: string,
  userId: string
): Promise<OwnershipCheckResult> {
  if (!documentId || typeof documentId !== "string") {
    return { ok: false, status: 400, error: "Missing document id" };
  }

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

  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("id", documentId)
    .eq("owner_id", userId)
    .maybeSingle<OwnedDocument>();

  if (error) {
    return { ok: false, status: 500, error: "Failed to load document" };
  }

  if (!data) {
    return { ok: false, status: 404, error: "Document not found" };
  }

  return { ok: true, document: data };
}

export function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ ok: false, error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function jsonOk<T extends Record<string, unknown>>(data: T): Response {
  return new Response(JSON.stringify({ ok: true, ...data }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
