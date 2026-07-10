"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function uploadPaper(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const file = formData.get("file") as File;
  const title = formData.get("title") as string;
  const subject = formData.get("subject") as string;
  const courseCode = (formData.get("courseCode") as string) || null;
  const examType = formData.get("examType") as string;
  const year = formData.get("year") ? Number(formData.get("year")) : null;
  const semester = (formData.get("semester") as string) || null;

  if (!file || !title || !subject || !examType) {
    return { error: "Please fill in all required fields" };
  }

  const paperId = crypto.randomUUID();
  const storagePath = `${user.id}/${paperId}/${file.name}`;

  const { error: uploadError } = await supabase.storage
    .from("papers")
    .upload(storagePath, file, { upsert: false });

  if (uploadError) {
    return { error: uploadError.message };
  }

  const { error: dbError } = await supabase.from("previous_papers").insert({
    id: paperId,
    owner_id: user.id,
    title,
    subject,
    course_code: courseCode,
    exam_type: examType,
    year,
    semester,
    storage_path: storagePath,
    mime_type: file.type,
    size_bytes: file.size,
  });

  if (dbError) {
    await supabase.storage.from("papers").remove([storagePath]);
    return { error: dbError.message };
  }

  revalidatePath("/papers");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deletePaper(id: string, storagePath: string | null) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  if (storagePath) {
    await supabase.storage.from("papers").remove([storagePath]);
  }

  const { error } = await supabase
    .from("previous_papers")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id);

  if (error) {
    return { error: error.message };
  }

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
