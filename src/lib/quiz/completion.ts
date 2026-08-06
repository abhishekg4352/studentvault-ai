"use client";

export function getQuizCompletedKey(documentId: string): string {
  return `studentvault_quiz_completed_${documentId}`;
}

export function isQuizCompleted(documentId: string): boolean {
  if (typeof window === "undefined" || !documentId) return false;
  return localStorage.getItem(getQuizCompletedKey(documentId)) === "true";
}

export function markQuizCompleted(documentId: string): void {
  if (typeof window === "undefined" || !documentId) return;
  localStorage.setItem(getQuizCompletedKey(documentId), "true");
  window.dispatchEvent(
    new CustomEvent("quiz-completed", { detail: { documentId } })
  );
}
