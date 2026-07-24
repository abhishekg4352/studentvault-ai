import { createClient } from "@/lib/supabase/server";
import { NextRequest } from "next/server";
import { validateDocumentName } from "@/lib/vault/validation";
import { logError } from "@/lib/logger";
import { jsonError, jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUPPORTED_MIME_TYPES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

const EXTENSION_TO_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

function getDocType(mimeType: string): string {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType.includes("word")) return "docx";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint"))
    return "pptx";
  if (mimeType === "text/plain") return "txt";
  if (mimeType === "text/markdown") return "md";
  return "note";
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonError("Unauthorized", 401);
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string) || file?.name || "Untitled";
    const description = formData.get("description") as string | null;
    const course = formData.get("course") as string | null;

    if (!file || file.size === 0) {
      return jsonError("No file provided or file is empty", 400);
    }

    const maxSize = 100 * 1024 * 1024; // 100 MB
    if (file.size > maxSize) {
      return jsonError("File too large", 400);
    }

    // Infer MIME type from extension when browser doesn't provide one
    let resolvedType = file.type;
    if (!resolvedType || resolvedType === "application/octet-stream") {
      const ext = file.name.toLowerCase().split(".").pop();
      if (ext && EXTENSION_TO_MIME[`.${ext}`]) {
        resolvedType = EXTENSION_TO_MIME[`.${ext}`];
      }
    }

    if (!SUPPORTED_MIME_TYPES.includes(resolvedType)) {
      return jsonError("Unsupported file type. Supported types: PDF, TXT, MD, and images.", 400);
    }

    const docId = crypto.randomUUID();
    // Validate and sanitize filename before using in storage path
    const nameValidation = validateDocumentName(file.name);
    const safeName = nameValidation.ok ? nameValidation.trimmed : `document-${docId}`;
    const storagePath = `${user.id}/${docId}/${safeName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from("vault")
      .upload(storagePath, buffer, {
        contentType: resolvedType,
        upsert: false,
      });

    if (uploadError) {
      return jsonError("Failed to upload file to storage", 500);
    }

    const docType = getDocType(resolvedType);

    const { error: dbError } = await supabase.from("documents").insert({
      id: docId,
      owner_id: user.id,
      title,
      description,
      course,
      type: docType,
      storage_path: storagePath,
      mime_type: resolvedType,
      size_bytes: file.size,
    });

    if (dbError) {
      logError("Upload.DB", dbError);
      await supabase.storage.from("vault").remove([storagePath]);
      return jsonError("Upload failed. Please try again.", 500);
    }

    return jsonOk({ documentId: docId });
  } catch (error) {
    logError("Upload", error);
    return jsonError("Internal server error", 500);
  }
}
