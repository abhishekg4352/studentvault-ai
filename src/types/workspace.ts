export type WorkspaceTabId =
  | "learning_hub"
  | "summary"
  | "chat"
  | "quiz"
  | "ai_tutor"
  | "notes"
  | "questions"
  | "flashcards";

export type WorkspaceAction = "summary" | "notes" | "questions" | "flashcards";

export type OutputStatus = "idle" | "loading" | "ready" | "error";

export interface OutputCell<T> {
  status: OutputStatus;
  data?: T;
  error?: string;
}

export interface WorkspaceDocumentMetadata {
  id: string;
  userId: string;
  name: string;
  filePath: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface WorkspaceDocument extends WorkspaceDocumentMetadata {
  extractedText: string;
  sourceChars: number;
  truncated: boolean;
}

export interface SummaryResult {
  summary: string;
  keyConcepts: string[];
  examTopics: string[];
  practiceQuestions: string[];
  truncated: boolean;
  sourceChars: number;
}

export interface NotesSection {
  title: string;
  bullets: string[];
}

export interface NotesResult {
  sections: NotesSection[];
}

export interface Question {
  question: string;
  answer: string;
}

export interface QuestionsResult {
  questions: Question[];
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface FlashcardsResult {
  cards: Flashcard[];
}

export type WorkspaceOutputs = {
  summary: OutputCell<SummaryResult>;
  notes: OutputCell<NotesResult>;
  questions: OutputCell<QuestionsResult>;
  flashcards: OutputCell<FlashcardsResult>;
};

export type AiOutputActionResult<T> = {
  ok: true;
  data: T;
};

export type AiOutputActionError = {
  ok: false;
  error: string;
};

export type AiOutputActionResponse<T> =
  | AiOutputActionResult<T>
  | AiOutputActionError;

export interface RunActionOptions {
  regenerate?: boolean;
}

export interface CachedDocument {
  document: WorkspaceDocument;
  cachedAt: number;
}
