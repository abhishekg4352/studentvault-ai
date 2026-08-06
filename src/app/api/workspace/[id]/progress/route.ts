import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProgress, upsertProgress, type ProgressInput } from "@/lib/workspace/progress";
import { jsonError, jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const progress = await getProgress(user.id, id);
  return jsonOk({ progress });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as ProgressInput;

  const progress = await upsertProgress(user.id, id, {
    pagesRead: typeof body.pagesRead === "number" ? body.pagesRead : undefined,
    timeSpentSeconds:
      typeof body.timeSpentSeconds === "number" ? body.timeSpentSeconds : undefined,
    topicsCompleted: Array.isArray(body.topicsCompleted)
      ? body.topicsCompleted
      : undefined,
    quizBestScore:
      typeof body.quizBestScore === "number" ? body.quizBestScore : undefined,
    flashcardsCompleted:
      typeof body.flashcardsCompleted === "number"
        ? body.flashcardsCompleted
        : undefined,
    confidenceScore:
      typeof body.confidenceScore === "number" ? body.confidenceScore : undefined,
    readingSpeedWpm:
      typeof body.readingSpeedWpm === "number" ? body.readingSpeedWpm : undefined,
    lastPosition:
      typeof body.lastPosition === "number" ? body.lastPosition : undefined,
  });

  if (!progress) return jsonError("Failed to save progress", 500);
  return jsonOk({ progress });
}
