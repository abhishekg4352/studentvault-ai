import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function downloadPdfFromStorage(filePath: string): Promise<Buffer> {
  console.log("[DIAG] downloadPdfFromStorage() called with filePath:", filePath);
  console.time("[DIAG] downloadPdfFromStorage total");

  if (!filePath || typeof filePath !== "string") {
    console.error("[DIAG] *** THROW: filePath is required ***");
    const err = new Error("filePath is required");
    console.error("[DIAG] Exception:", err);
    console.error("[DIAG] Stack:", err.stack);
    console.timeEnd("[DIAG] downloadPdfFromStorage total");
    throw err;
  }

  console.log("[DIAG] downloadPdfFromStorage: calling cookies()");
  console.time("[DIAG] storage.cookies()");
  let cookieStore;
  try {
    cookieStore = await cookies();
    console.log("[DIAG] downloadPdfFromStorage: cookies() OK");
  } catch (e) {
    console.error("[DIAG] *** CATCH: storage cookies() threw ***");
    console.error("[DIAG] Exception:", e);
    console.error("[DIAG] Stack:", (e as Error).stack);
    console.timeEnd("[DIAG] downloadPdfFromStorage total");
    throw e;
  } finally {
    console.timeEnd("[DIAG] storage.cookies()");
  }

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

  console.log("[DIAG] downloadPdfFromStorage: calling supabase.storage.from('vault').download()");
  console.time("[DIAG] storage.download");
  let data: Blob | null = null;
  try {
    const result = await supabase.storage.from("vault").download(filePath);
    data = result.data;
    if (result.error) {
      console.error("[DIAG] downloadPdfFromStorage: storage download returned error:", result.error);
    }
    console.log("[DIAG] downloadPdfFromStorage: storage download done, data=", data ? `size=${data.size}` : "null");
  } catch (e) {
    console.error("[DIAG] *** CATCH: storage.download() threw ***");
    console.error("[DIAG] Exception:", e);
    console.error("[DIAG] Stack:", (e as Error).stack);
    console.timeEnd("[DIAG] downloadPdfFromStorage total");
    throw e;
  } finally {
    console.timeEnd("[DIAG] storage.download");
  }

  if (!data) {
    console.error("[DIAG] *** THROW: Failed to download, data is null ***");
    const err = new Error("Failed to download PDF from storage: unknown error");
    console.error("[DIAG] Exception:", err);
    console.error("[DIAG] Stack:", err.stack);
    console.timeEnd("[DIAG] downloadPdfFromStorage total");
    throw err;
  }

  console.log("[DIAG] downloadPdfFromStorage: calling data.arrayBuffer()");
  console.time("[DIAG] arrayBuffer");
  let arrayBuffer: ArrayBuffer;
  try {
    arrayBuffer = await data.arrayBuffer();
    console.log("[DIAG] downloadPdfFromStorage: arrayBuffer() OK, byteLength =", arrayBuffer.byteLength);
  } catch (e) {
    console.error("[DIAG] *** CATCH: arrayBuffer() threw ***");
    console.error("[DIAG] Exception:", e);
    console.error("[DIAG] Stack:", (e as Error).stack);
    console.timeEnd("[DIAG] downloadPdfFromStorage total");
    throw e;
  } finally {
    console.timeEnd("[DIAG] arrayBuffer");
  }

  console.timeEnd("[DIAG] downloadPdfFromStorage total");
  return Buffer.from(arrayBuffer);
}
