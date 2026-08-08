import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeStorageFilename } from "@/lib/storage/filename";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    const formData = await request.formData();

    const file = formData.get("file");
    const title = String(formData.get("title") ?? "").trim();
    const subject = String(formData.get("subject") ?? "").trim();
    const courseCode =
      String(formData.get("courseCode") ?? "").trim() || null;
    const examType = String(formData.get("examType") ?? "").trim();
    const yearValue = String(formData.get("year") ?? "").trim();
    const semester =
      String(formData.get("semester") ?? "").trim() || null;

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a PDF file." },
        { status: 400 }
      );
    }

    if (!title || !subject || !examType) {
      return NextResponse.json(
        { error: "Please fill in all required fields." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Only PDF files are allowed." },
        { status: 400 }
      );
    }

    // Previous Papers: keep uploads reasonably small.
    // Supabase recommends standard uploads for files <= ~6 MB.
    const MAX_SIZE = 6 * 1024 * 1024;

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        {
          error:
            "PDF is too large. Please upload a file smaller than 6 MB.",
        },
        { status: 400 }
      );
    }

    const year = yearValue ? Number(yearValue) : null;

    if (
      year !== null &&
      (!Number.isInteger(year) || year < 2000 || year > 2030)
    ) {
      return NextResponse.json(
        { error: "Invalid year." },
        { status: 400 }
      );
    }

    const paperId = crypto.randomUUID();

    const safeFileName = sanitizeStorageFilename(
      file.name,
      `paper-${paperId}`
    );

    const storagePath = `${user.id}/${paperId}/${safeFileName}`;

    /*
     * Convert the incoming multipart File into an ArrayBuffer.
     * This avoids relying on the original browser File object
     * being forwarded through a Server Action.
     */
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from("papers")
      .upload(storagePath, arrayBuffer, {
        contentType: "application/pdf",
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      console.error("Previous Papers storage upload failed:", {
        message: uploadError.message,
        name: uploadError.name,
        statusCode: uploadError.statusCode,
        storagePath,
      });

      return NextResponse.json(
        {
          error: `Storage upload failed: ${uploadError.message}`,
        },
        { status: 500 }
      );
    }

    /*
     * Only create the DB row after Storage succeeds.
     */
    const { error: dbError } = await supabase
      .from("previous_papers")
      .insert({
        id: paperId,
        owner_id: user.id,
        title,
        subject,
        course_code: courseCode,
        exam_type: examType,
        year,
        semester,
        storage_path: storagePath,
        mime_type: "application/pdf",
        size_bytes: file.size,
      });

    if (dbError) {
      console.error("Previous Papers DB insert failed:", dbError);

      // Roll back the Storage object if DB insertion fails.
      await supabase.storage
        .from("papers")
        .remove([storagePath]);

      return NextResponse.json(
        { error: `Database insert failed: ${dbError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      paperId,
      storagePath,
    });
  } catch (error) {
    console.error("Previous Papers upload route failed:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected upload error.",
      },
      { status: 500 }
    );
  }
}
