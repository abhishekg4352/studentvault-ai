import type { SummaryResult } from "@/types/workspace";

export type { SummaryResult };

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
  