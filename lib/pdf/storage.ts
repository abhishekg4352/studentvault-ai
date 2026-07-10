import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function downloadPdfFromStorage(filePath: string): Promise<Buffer> {
  if (!filePath || typeof filePath !== "string") {
    throw new Error("filePath is required");
  }

  const cookieStore = await cookies();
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

  const { data, error } = await supabase.storage.from("vault").download(filePath);

  if (error || !data) {
    throw new Error(
      `Failed to download PDF from storage: ${error?.message ?? "unknown error"}`
    );
  }

  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
