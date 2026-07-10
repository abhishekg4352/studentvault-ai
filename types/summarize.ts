export interface SummaryResult {
    summary: string;
    keyConcepts: string[];
    examTopics: string[];
    practiceQuestions: string[];
    truncated: boolean;
    sourceChars: number;
  }
  
  export interface SummarizeRequest {
    documentId: string;
  }
  
  export interface SummarizeResponse {
    ok: true;
    data: SummaryResult;
  }
  
  export interface SummarizeError {
    ok: false;
    error: string;
  }
  