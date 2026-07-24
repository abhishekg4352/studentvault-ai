import { SummarizeContainer } from "@/components/summarize/SummarizeContainer";

export const metadata = {
  title: "Summarize | StudentVault",
  description:
    "Generate AI summaries, key concepts, exam topics, and practice questions from your PDFs.",
};

export default async function SummarizePage() {
  return <SummarizeContainer />;
}
