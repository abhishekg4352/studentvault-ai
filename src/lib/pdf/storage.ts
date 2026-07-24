import { createClient } from "@/lib/supabase/server";

export async function downloadPdfFromStorage(filePath: string): Promise<Buffer> {
  if (!filePath || typeof filePath !== "string") {
    throw new Error("filePath is required");
  }

  const supabase = await createClient();

  let data: Blob | null = null;
  try {
    const result = await supabase.storage.from("vault").download(filePath);
    data = result.data;
    if (result.error) {
      throw new Error(
        `Failed to download PDF from storage: ${result.error.message ?? "unknown error"}`
      );
    }
  } catch (e) {
    throw e;
  }

  if (!data) {
    throw new Error("Failed to download PDF from storage: unknown error");
  }

  let arrayBuffer: ArrayBuffer;
  try {
    arrayBuffer = await data.arrayBuffer();
  } catch (e) {
    throw e;
  }

  return Buffer.from(arrayBuffer);
}
