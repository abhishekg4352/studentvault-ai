import { getProvider } from "@/lib/ai/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return new Response(JSON.stringify({ ok: false, error: "Not allowed" }), { status: 403, headers: { "Content-Type": "application/json" } });
  }

  try {
    const provider = await getProvider();
    let out = "";
    for await (const d of provider.chat([{ role: "user", content: "Say hello" }], { temperature: 0.1 })) {
      out += d;
      if (out.length > 2000) break;
    }
    return new Response(JSON.stringify({ ok: true, provider: provider.id, output: out }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ ok: false, error: message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}
