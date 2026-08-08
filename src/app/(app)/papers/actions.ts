"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sanitizeStorageFilename } from "@/lib/storage/filename";
import type { GeneratedPaper, PaperGenerateMode } from "@/types/papers";

export async function uploadPaper(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    console.error("[PAPERS] Auth error:", authError);
    return { error: authError.message };
  }

  if (!user) {
    return { error: "Not authenticated" };
  }

  const file = formData.get("file");

  const title = String(formData.get("title") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const courseCode =
    String(formData.get("courseCode") ?? "").trim() || null;
  const examType = String(formData.get("examType") ?? "").trim();
  const semester =
    String(formData.get("semester") ?? "").trim() || null;

  const yearValue = String(formData.get("year") ?? "").trim();
  const year = yearValue ? Number(yearValue) : null;

  if (!(file instanceof File)) {
    return { error: "Please select a PDF file" };
  }

  if (file.size === 0) {
    return { error: "The selected file is empty" };
  }

  if (!title) {
    return { error: "Paper title is required" };
  }

  if (!subject) {
    return { error: "Subject is required" };
  }

  if (!examType) {
    return { error: "Exam type is required" };
  }

  if (year !== null && (!Number.isInteger(year) || year < 2000 || year > 2030)) {
    return { error: "Please enter a valid year" };
  }

  const paperId = crypto.randomUUID();

  const safeFileName = sanitizeStorageFilename(
    file.name,
    `paper-${paperId}`
  );

  const storagePath = `${user.id}/${paperId}/${safeFileName}`;

  console.log("[PAPERS] Starting upload:", {
    userId: user.id,
    paperId,
    title,
    subject,
    storagePath,
    size: file.size,
    type: file.type,
  });

  // --------------------------------------------------
  // 1. Upload file to Supabase Storage
  // --------------------------------------------------

  const { error: uploadError } = await supabase.storage
    .from("papers")
    .upload(storagePath, file, {
      upsert: false,
      contentType: file.type || "application/pdf",
    });

  if (uploadError) {
    console.error("[PAPERS] Storage upload failed:", uploadError);

    return {
      error: `Storage upload failed: ${uploadError.message}`,
    };
  }

  console.log("[PAPERS] Storage upload successful");

  // --------------------------------------------------
  // 2. Insert database record
  // --------------------------------------------------

  const { data: insertedPaper, error: dbError } = await supabase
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
      mime_type: file.type || "application/pdf",
      size_bytes: file.size,
    })
    .select(
      "id, owner_id, title, subject, course_code, exam_type, year, semester, storage_path, mime_type, size_bytes, download_count, deleted_at, created_at"
    )
    .single();

  if (dbError) {
    console.error("[PAPERS] Database insert failed:", dbError);

    // Remove orphaned storage file
    const { error: cleanupError } = await supabase.storage
      .from("papers")
      .remove([storagePath]);

    if (cleanupError) {
      console.error(
        "[PAPERS] Failed to clean up storage:",
        cleanupError
      );
    }

    return {
      error: `Database insert failed: ${dbError.message}`,
    };
  }

  // --------------------------------------------------
  // 3. Verify that Supabase actually returned the row
  // --------------------------------------------------

  if (!insertedPaper) {
    console.error("[PAPERS] Insert returned no row");

    await supabase.storage
      .from("papers")
      .remove([storagePath]);

    return {
      error: "Paper upload completed but the database did not return the inserted paper.",
    };
  }

  console.log("[PAPERS] Database insert successful:", insertedPaper);

  revalidatePath("/papers");
  revalidatePath("/dashboard");

  return {
    success: true,
    paper: insertedPaper,
  };
}

/** Soft-delete a paper → moves it to Trash (kept 7 days). */
export async function deletePaper(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("previous_papers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("owner_id", user.id)
    .is("deleted_at", null);

  if (error) return { error: error.message };
  revalidatePath("/papers");
  return { success: true };
}

/** Soft-delete a whole subject folder → all its papers & saved papers go to Trash. */
export async function deleteFolder(subject: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const now = new Date().toISOString();
  await supabase
    .from("previous_papers")
    .update({ deleted_at: now })
    .eq("owner_id", user.id)
    .eq("subject", subject)
    .is("deleted_at", null);
  await supabase
    .from("generated_papers")
    .update({ deleted_at: now })
    .eq("user_id", user.id)
    .eq("subject", subject)
    .is("deleted_at", null);

  revalidatePath("/papers");
  return { success: true };
}

/** Bring a trashed item back to its folder. */
export async function restoreTrashedItem(id: string, kind: "paper" | "saved") {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const table = kind === "paper" ? "previous_papers" : "generated_papers";
  const ownerCol = kind === "paper" ? "owner_id" : "user_id";
  const { error } = await supabase
    .from(table)
    .update({ deleted_at: null })
    .eq("id", id)
    .eq(ownerCol, user.id);

  if (error) return { error: error.message };
  revalidatePath("/papers");
  return { success: true };
}

/** Permanently delete a trashed item (removes the paper file from storage too). */
export async function deleteForeverItem(id: string, kind: "paper" | "saved") {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  if (kind === "paper") {
    const { data: existing } = await supabase
      .from("previous_papers")
      .select("storage_path")
      .eq("id", id)
      .eq("owner_id", user.id)
      .maybeSingle<{ storage_path: string | null }>();
    if (existing?.storage_path) {
      await supabase.storage.from("papers").remove([existing.storage_path]);
    }
    const { error } = await supabase
      .from("previous_papers")
      .delete()
      .eq("id", id)
      .eq("owner_id", user.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("generated_papers")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
  }

  revalidatePath("/papers");
  return { success: true };
}

/** Permanently delete everything currently in the user's Trash. */
export async function emptyTrash() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: trashedPapers } = await supabase
    .from("previous_papers")
    .select("storage_path")
    .eq("owner_id", user.id)
    .not("deleted_at", "is", null);

  const paths = (trashedPapers ?? [])
    .map((p) => p.storage_path)
    .filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    await supabase.storage.from("papers").remove(paths);
  }

  await supabase
    .from("previous_papers")
    .delete()
    .eq("owner_id", user.id)
    .not("deleted_at", "is", null);
  await supabase
    .from("generated_papers")
    .delete()
    .eq("user_id", user.id)
    .not("deleted_at", "is", null);

  revalidatePath("/papers");
  return { success: true };
}

/** Remove trash items older than 7 days forever (runs on page load). */
export async function purgeTrash(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const cutoff = new Date(Date.now() - 7 * 86400000).toISOString();

  const { data: expiredPapers } = await supabase
    .from("previous_papers")
    .select("storage_path")
    .eq("owner_id", user.id)
    .lt("deleted_at", cutoff);

  const paths = (expiredPapers ?? [])
    .map((p) => p.storage_path)
    .filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    await supabase.storage.from("papers").remove(paths);
  }

  await supabase
    .from("previous_papers")
    .delete()
    .eq("owner_id", user.id)
    .lt("deleted_at", cutoff);
  await supabase
    .from("generated_papers")
    .delete()
    .eq("user_id", user.id)
    .lt("deleted_at", cutoff);
}

export async function saveGeneratedPaper(input: {
  subject: string;
  mode: PaperGenerateMode;
  paper: GeneratedPaper;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const subject = input.subject.trim().slice(0, 120);
  const title = input.paper.title.trim().slice(0, 160);
  if (!subject || !title) {
    return { error: "Subject and title are required" };
  }
  if (!input.paper.questions?.length) {
    return { error: "Cannot save an empty paper" };
  }

  const { error } = await supabase.from("generated_papers").insert({
    user_id: user.id,
    subject,
    mode: input.mode,
    title,
    content: input.paper as unknown as Record<string, unknown>,
  });

  if (error) return { error: error.message };
  revalidatePath("/papers");
  return { success: true };
}

/** Soft-delete a saved paper → moves it to Trash (kept 7 days). */
export async function deleteSavedPaper(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("generated_papers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .is("deleted_at", null);

  if (error) return { error: error.message };
  revalidatePath("/papers");
  return { success: true };
}

export async function incrementDownload(id: string) {
  const supabase = await createClient();

  const { data: paper } = await supabase
    .from("previous_papers")
    .select("download_count")
    .eq("id", id)
    .single();

  if (paper) {
    await supabase
      .from("previous_papers")
      .update({ download_count: (paper.download_count ?? 0) + 1 })
      .eq("id", id);
  }

  revalidatePath("/papers");
}
