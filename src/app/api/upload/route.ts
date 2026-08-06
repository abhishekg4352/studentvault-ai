import { createClient } from "@/lib/supabase/server";
import { NextRequest } from "next/server";
import { validateDocumentName } from "@/lib/vault/validation";
import { logError } from "@/lib/logger";
import { jsonError, jsonOk } from "@/lib/response";
import { createFileResource } from "@/lib/library/resources";
import { resourceTypeFromFile } from "@/lib/library/links";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Broad allowlist covering the Smart Vault resource types: PDF, PPT, DOCX,
// TXT/MD, images, video, audio, archives and common code files.
const EXTENSION_TO_MIME: Record<string, string> = {
  // documents
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".odt": "application/vnd.oasis.opendocument.text",
  ".rtf": "application/rtf",
  // slides
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".odp": "application/vnd.oasis.opendocument.presentation",
  // images
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".bmp": "image/bmp",
  // video
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".avi": "video/x-msvideo",
  ".mkv": "video/x-matroska",
  ".webm": "video/webm",
  // audio
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".flac": "audio/flac",
  // archives
  ".zip": "application/zip",
  ".rar": "application/vnd.rar",
  ".7z": "application/x-7z-compressed",
  ".tar": "application/x-tar",
  ".gz": "application/gzip",
  // code
  ".js": "text/javascript",
  ".ts": "text/typescript",
  ".tsx": "text/typescript",
  ".py": "text/x-python",
  ".java": "text/x-java-source",
  ".c": "text/x-c",
  ".cpp": "text/x-c++src",
  ".h": "text/x-c",
  ".go": "text/x-go",
  ".rs": "text/x-rust",
  ".html": "text/html",
  ".css": "text/css",
  ".sql": "text/x-sql",
  ".sh": "text/x-shellscript",
  ".ipynb": "application/json",
  ".json": "application/json",
};

const SUPPORTED_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.oasis.opendocument.text",
  "application/rtf",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.oasis.opendocument.presentation",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/bmp",
  "video/mp4",
  "video/quicktime",
  "video/x-msvideo",
  "video/x-matroska",
  "video/webm",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/mp4",
  "audio/flac",
  "application/zip",
  "application/vnd.rar",
  "application/x-7z-compressed",
  "application/x-tar",
  "application/gzip",
  "text/javascript",
  "text/typescript",
  "text/x-python",
  "text/x-java-source",
  "text/x-c",
  "text/x-c++src",
  "text/x-go",
  "text/x-rust",
  "text/html",
  "text/css",
  "text/x-sql",
  "text/x-shellscript",
  "application/json",
]);

function isSupportedMime(mime: string): boolean {
  if (SUPPORTED_MIME_TYPES.has(mime)) return true;
  // Accept any text/* and image/* beyond the explicit list
  if (mime.startsWith("text/") || mime.startsWith("image/")) return true;
  return false;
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

    const maxSize = 200 * 1024 * 1024; // 200 MB (video/audio allowance)
    if (file.size > maxSize) {
      return jsonError("File too large (max 200 MB)", 400);
    }

    // Infer MIME type from extension when browser doesn't provide one
    let resolvedType = file.type;
    if (!resolvedType || resolvedType === "application/octet-stream") {
      const ext = file.name.toLowerCase().split(".").pop();
      if (ext && EXTENSION_TO_MIME[`.${ext}`]) {
        resolvedType = EXTENSION_TO_MIME[`.${ext}`];
      }
    }

    if (!resolvedType || !isSupportedMime(resolvedType)) {
      return jsonError(
        "Unsupported file type. Supported: PDF, PPT, DOCX, TXT/MD, images, video, audio, ZIP and code files.",
        400
      );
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

    const { error: dbError } = await supabase.from("documents").insert({
      id: docId,
      owner_id: user.id,
      title,
      description,
      course,
      type: resourceTypeFromFile(file.name, resolvedType),
      storage_path: storagePath,
      mime_type: resolvedType,
      size_bytes: file.size,
    });

    if (dbError) {
      logError("Upload.DB", dbError);
      await supabase.storage.from("vault").remove([storagePath]);
      return jsonError("Upload failed. Please try again.", 500);
    }

    // Smart Vault: create the library resource linked to the document.
    const resource = await createFileResource({
      ownerId: user.id,
      title,
      description,
      documentId: docId,
      storagePath,
      mimeType: resolvedType,
      sizeBytes: file.size,
      fileName: file.name,
      course,
    });

    if (!resource) {
      // The document is stored but the library row failed — surface it so the
      // client can retry rather than silently losing the resource.
      logError("Upload.Resource", "createFileResource returned null");
      return jsonError("File uploaded but failed to index in Smart Vault", 500);
    }

    return jsonOk({
      documentId: docId,
      resourceId: resource.id,
      aiStatus: resource.ai_status,
    });
  } catch (error) {
    logError("Upload", error);
    return jsonError("Internal server error", 500);
  }
}
