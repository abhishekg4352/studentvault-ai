import { NextResponse } from "next/server";
import { groq } from "@/lib/ai";

export async function GET() {
  // Unauthenticated diagnostic that spends Groq credits on every hit — dev only,
  // matching the guard on the other /api/debug routes.
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ success: false, error: "Not allowed" }, { status: 403 });
  }

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "user",
          content: "Say hello to StudentVault AI"
        }
      ]
    });

    return NextResponse.json({
      success: true,
      result: response.choices[0].message.content
    });
  } catch {
    return NextResponse.json({
      success: false,
      error: "An error occurred during the test request"
    });
  }
}
