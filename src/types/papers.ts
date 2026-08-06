export type GeneratedQuestionType = "mcq" | "short" | "long";

export interface GeneratedQuestion {
  type: GeneratedQuestionType;
  question: string;
  options: string[] | null;
  answer: string;
  marks: number;
  /** Brief explanation of why the answer is correct (optional — older saved papers lack it). */
  explanation?: string;
}

export interface GeneratedPaper {
  title: string;
  instructions: string;
  durationMinutes: number;
  totalMarks: number;
  questions: GeneratedQuestion[];
}

export type PaperGenerateMode = "test" | "exam";

/** A saved generated paper row from the `generated_papers` table. */
export interface SavedPaper {
  id: string;
  subject: string;
  mode: PaperGenerateMode;
  title: string;
  content: GeneratedPaper;
  created_at: string;
  deleted_at?: string | null;
}

/** A single entry shown in the Trash view. */
export type TrashItemKind = "paper" | "saved";

export interface TrashItem {
  kind: TrashItemKind;
  id: string;
  subject: string;
  title: string;
  deletedAt: string;
  meta: string;
}
