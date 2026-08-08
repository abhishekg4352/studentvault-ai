import { createRoute, invalidInput, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { sanitizeStorageFilename } from "@/lib/storage/filename";
import { logError } from "@/lib/logger";
import { jsonOk } from "@/lib/response";
import { createFileResource } from "@/lib/library/resources";
import { resourceTypeFromFile } from "@/lib/library/links";
import { UPLOAD_ERROR_CODES } from "@/lib/upload/error-codes";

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

/**
 * POST /api/upload — store a file in the vault and index it in Smart Vault.
 *
 * Takes multipart form data rather than JSON, so it declares no body schema;
 * the form is parsed and checked inside the handler.
 */
export const POST = createRoute({
  rateLimit: RATE_LIMITS.upload,
  handler: async ({ req, supabase, userId, limits }) => {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string) || file?.name || "Untitled";
    const description = formData.get("description") as string | null;
    const course = formData.get("course") as string | null;

    if (!file || file.size === 0) {
      throw invalidInput("No file provided or file is empty");
    }

    if (file.size > limits.upload.maxFileBytes) {
      const mb = Math.round(limits.upload.maxFileBytes / (1024 * 1024));
      throw invalidInput(`File too large (max ${mb} MB)`);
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
      throw invalidInput(
        "Unsupported file type. Supported: PDF, PPT, DOCX, TXT/MD, images, video, audio, ZIP and code files."
      );
    }

    const docId = crypto.randomUUID();
    const safeName = sanitizeStorageFilename(file.name, `document-${docId}`);
    const storagePath = `${userId}/${docId}/${safeName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from("vault")
      .upload(storagePath, buffer, {
        contentType: resolvedType,
        upsert: false,
      });

    if (uploadError) {
      logError("upload:storage", uploadError, {
        code: UPLOAD_ERROR_CODES.STORAGE_UPLOAD_FAILED,
        storagePath,
      });
      throw upstreamFailure("Could not store the file. Please try again.");
    }

    const { error: dbError } = await supabase.from("documents").insert({
      id: docId,
      owner_id: userId,
      title,
      description,
      course,
      type: resourceTypeFromFile(file.name, resolvedType),
      storage_path: storagePath,
      mime_type: resolvedType,
      size_bytes: file.size,
    });

    if (dbError) {
      // Remove the stored object so a failed insert does not orphan a file.
      logError("upload:db", dbError, {
        code: UPLOAD_ERROR_CODES.DOCUMENT_INSERT_FAILED,
        documentId: docId,
      });
      await supabase.storage.from("vault").remove([storagePath]);
      throw upstreamFailure("Upload failed. Please try again.");
    }

    // Smart Vault: create the library resource linked to the document.
    const resource = await createFileResource({
      ownerId: userId,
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
      // The document is stored but the library row failed. The real cause
      // (Postgres/PostgREST error code, details, hint) was already logged
      // inside createFileResource() under UPLOAD_ERROR_CODES.RESOURCE_INSERT_FAILED
      // — this entry just links it to the document so the two can be
      // correlated from the documentId alone.
      logError("upload:resource", "createFileResource returned null", {
        code: UPLOAD_ERROR_CODES.RESOURCE_INSERT_FAILED,
        documentId: docId,
      });
      throw upstreamFailure("File uploaded but failed to index in Smart Vault");
    }

    return jsonOk(
      {
        documentId: docId,
        resourceId: resource.id,
        aiStatus: resource.ai_status,
      },
      { status: 201 }
    );
  },
});
