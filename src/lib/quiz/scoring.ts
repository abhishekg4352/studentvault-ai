import {
  QUIZ_DEFAULTS,
  type DifficultyLevel,
} from "@/lib/quiz/constants";
import type {
  QuizAnswer,
  QuizAttempt,
  QuizPayload,
  QuizQuestion,
  QuizResult,
  TopicScore,
  WeakTopic,
} from "@/lib/quiz/types";

function arraysEqualUnordered(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const norm = (s: string) => s.trim().toLowerCase();
  const setA = new Set(a.map(norm));
  return b.every((x) => setA.has(norm(x)));
}

function singleEqual(expected: string, given: string): boolean {
  return expected.trim().toLowerCase() === given.trim().toLowerCase();
}

function isCorrect(question: QuizQuestion, answer: QuizAnswer | undefined): boolean {
  if (!answer) return false;
  if (question.type === "mcq" || question.type === "true_false") {
    return singleEqual(question.correct as string, answer.value);
  }
  if (question.type === "fill_blank") {
    const accepted = question.correct as string[];
    return arraysEqualUnordered(accepted, [answer.value]);
  }
  return false;
}

// DIFFICULTY_WEIGHT removed because it's not currently used; keep logic simple

export function scoreAttempt(
  payload: QuizPayload,
  attempt: QuizAttempt
): QuizResult {
  const startedAt = new Date(attempt.startedAt).getTime();
  const completedAt = attempt.completedAt
    ? new Date(attempt.completedAt).getTime()
    : Date.now();
  const durationMs = completedAt - startedAt;

  let totalCorrect = 0;
  const topicMap = new Map<
    string,
    { correct: number; total: number; difficulty: DifficultyLevel }
  >();

  for (const q of payload.questions) {
    const ans = attempt.answers.find((a) => a.questionId === q.id);
    const correct = isCorrect(q, ans);
    if (correct) totalCorrect++;

    const existing = topicMap.get(q.topic);
    if (existing) {
      existing.total++;
      if (correct) existing.correct++;
    } else {
      topicMap.set(q.topic, {
        correct: correct ? 1 : 0,
        total: 1,
        difficulty: q.difficulty,
      });
    }
  }

  const topicScores: TopicScore[] = [...topicMap.entries()].map(
    ([topic, agg]) => ({
      topic,
      correct: agg.correct,
      total: agg.total,
      accuracy: agg.correct / agg.total,
      difficulty: agg.difficulty,
    })
  );

  return {
    totalCorrect,
    totalQuestions: payload.questions.length,
    accuracy:
      payload.questions.length === 0
        ? 0
        : totalCorrect / payload.questions.length,
    topicScores,
    weakTopics: findWeakTopics(topicScores),
    durationMs,
  };
}

export function findWeakTopics(scores: TopicScore[]): WeakTopic[] {
  const flagged = scores
    .filter((s) => s.accuracy < QUIZ_DEFAULTS.weakTopicThreshold)
    .map((s) => ({
      topic: s.topic,
      accuracy: s.accuracy,
      missedCount: s.total - s.correct,
      suggestedAction: pickSuggestedAction(s),
    }))
    .sort((a, b) => a.accuracy - b.accuracy);

  return flagged.slice(0, QUIZ_DEFAULTS.weakTopicLimit);
}

function pickSuggestedAction(
  score: TopicScore
): WeakTopic["suggestedAction"] {
  const missed = score.total - score.correct;
  if (score.difficulty === "hard" && missed > 0) return "read_summary";
  if (score.difficulty === "easy" && missed > 1) return "review_notes";
  return "practice_more";
}

export function formatAccuracy(accuracy: number): string {
  return `${Math.round(accuracy * 100)}%`;
}
