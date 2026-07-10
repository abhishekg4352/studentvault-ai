import { NextResponse } from "next/server";
import { groq } from "@/lib/ai";

export async function GET() {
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
