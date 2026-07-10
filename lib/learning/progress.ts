export interface SectionProgress {
    summary: boolean;
    notes: boolean;
    flashcards: boolean;
    questions: boolean;
  }
  
  export interface ProgressMetrics {
    completedCount: number;
    totalCount: number;
    percent: number;
    sectionProgress: SectionProgress;
  }
  
  export function computeProgress(
    sectionProgress: SectionProgress
  ): ProgressMetrics {
    const entries: (keyof SectionProgress)[] = [
      "summary",
      "notes",
      "flashcards",
      "questions",
    ];
    const completedCount = entries.reduce(
      (acc, key) => acc + (sectionProgress[key] ? 1 : 0),
      0
    );
    const totalCount = entries.length;
    const percent = Math.round((completedCount / totalCount) * 100);
    return { completedCount, totalCount, percent, sectionProgress };
  }
  
  export function toggleSection(
    current: SectionProgress,
    key: keyof SectionProgress
  ): SectionProgress {
    return { ...current, [key]: !current[key] };
  }
  