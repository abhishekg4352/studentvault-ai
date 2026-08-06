import { createClient } from "@/lib/supabase/server";

/** Download a file from the "papers" storage bucket (own papers). */
export async function downloadPaperFromStorage(
  filePath: string
): Promise<Buffer> {
  if (!filePath || typeof filePath !== "string") {
    throw new Error("filePath is required");
  }

  const supabase = await createClient();
  const result = await supabase.storage.from("papers").download(filePath);

  if (result.error || !result.data) {
    throw new Error(
      `Failed to download paper from storage: ${result.error?.message ?? "unknown error"}`
    );
  }

  return Buffer.from(await result.data.arrayBuffer());
}
