import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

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
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string) || file?.name || "Untitled";
    const description = formData.get("description") as string | null;
    const course = formData.get("course") as string | null;

    if (!file || file.size === 0) {
      return NextResponse.json(
        { error: "No file provided or file is empty" },
        { status: 400 }
      );
    }

    const maxSize = 100 * 1024 * 1024; // 100 MB
    if (file.size > maxSize) {
      return NextResponse.json({ error: "File too large" }, { status: 400 });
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
      return NextResponse.json(
        { error: `Unsupported file type. Supported types: PDF, TXT, MD, and images.` },
        { status: 400 }
      );
    }

    const docId = crypto.randomUUID();
    const storagePath = `${user.id}/${docId}/${file.name}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from("vault")
      .upload(storagePath, buffer, {
        contentType: resolvedType,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "Failed to upload file to storage" },
        { status: 500 }
      );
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
      console.error("DATABASE ERROR:", dbError);
    
      await supabase.storage.from("vault").remove([storagePath]);
    
      return NextResponse.json(
        {
          error: dbError.message,
          details: dbError,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, documentId: docId });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
