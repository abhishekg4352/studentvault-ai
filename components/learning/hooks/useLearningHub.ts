"use client";

import { useLearningContext } from "@/components/learning/LearningProvider";

export function useLearningHub() {
  return useLearningContext();
}
