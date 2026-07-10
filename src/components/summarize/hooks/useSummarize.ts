"use client";

import { useCallback, useState } from "react";
import type {
  SummarizeError,
  SummarizeResponse,
  SummaryResult,
} from "@/types/summarize";

type SummarizeState = {
  result: SummaryResult | null;
  isLoading: boolean;
  error: string | null;
};

export function useSummarize() {
  const [state, setState] = useState<SummarizeState>({
    result: null,
    isLoading: false,
    error: null,
  });

  const summarize = useCallback(async (documentId: string) => {
    setState({ result: null, isLoading: true, error: null });

    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId }),
      });

      const json = (await res.json()) as SummarizeResponse | SummarizeError;

      if (!res.ok || !("ok" in json) || json.ok !== true) {
        const msg = "error" in json ? json.error : `Request failed (${res.status})`;
        setState({ result: null, isLoading: false, error: msg });
        return;
      }

      setState({ result: json.data, isLoading: false, error: null });
    } catch (err) {
      setState({
        result: null,
        isLoading: false,
        error: err instanceof Error ? err.message : "Unexpected error",
      });
    }
  }, []);

  const reset = useCallback(() => {
    setState({ result: null, isLoading: false, error: null });
  }, []);

  return {
    result: state.result,
    isLoading: state.isLoading,
    error: state.error,
    summarize,
    reset,
  };
}
