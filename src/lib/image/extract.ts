import { groq } from "@/lib/ai";

export async function extractTextFromImage(
  buffer: Buffer,
  mimeType: string
) {
  const base64 = buffer.toString("base64");

  const completion = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",

    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              "Extract ALL readable text from this image. Return ONLY the text exactly as it appears. Do not summarize. Preserve paragraphs and line breaks.",
          },
          {
            type: "image_url",
            image_url: {
              url: `data:${mimeType};base64,${base64}`,
            },
          },
        ],
      },
    ],

    temperature: 0,
  });

  const text = completion.choices[0]?.message?.content ?? "";

  return {
    text,
    truncated: false,
    sourceChars: text.length,
  };
}
