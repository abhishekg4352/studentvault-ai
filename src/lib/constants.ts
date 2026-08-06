export const APP_NAME = "StudentVault AI";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/vault", label: "Resource Vault", icon: "FolderLock" },
  { href: "/papers", label: "Previous Papers", icon: "FileStack" },
  { href: "/tools/attendance", label: "Attendance", icon: "CalendarCheck" },
  { href: "/tools/gpa", label: "GPA Calculator", icon: "Calculator" },
] as const;

export const DOC_TYPES = [
  "pdf",
  "docx",
  "pptx",
  "txt",
  "md",
  "image",
  "note",
] as const;

export const PAPER_TYPES = ["midterm", "final", "quiz", "assignment", "other"] as const;

export const GRADING_SCALES = {
  "10": { label: "10 Point Scale", max: 10 },
  "4": { label: "4 Point Scale (US)", max: 4 },
  "100": { label: "Percentage", max: 100 },
} as const;

export type GradingScale = keyof typeof GRADING_SCALES;

export const GRADE_PRESETS: Record<GradingScale, { label: string; value: number }[]> = {
  "10": [
    { label: "O (Outstanding)", value: 10 },
    { label: "A+ (Excellent)", value: 9 },
    { label: "A (Very Good)", value: 8 },
    { label: "B+ (Good)", value: 7 },
    { label: "B (Above Avg)", value: 6 },
    { label: "C (Average)", value: 5 },
    { label: "P (Pass)", value: 4 },
    { label: "F (Fail)", value: 0 },
  ],
  "4": [
    { label: "A (4.0)", value: 4 },
    { label: "A- (3.7)", value: 3.7 },
    { label: "B+ (3.3)", value: 3.3 },
    { label: "B (3.0)", value: 3 },
    { label: "B- (2.7)", value: 2.7 },
    { label: "C+ (2.3)", value: 2.3 },
    { label: "C (2.0)", value: 2 },
    { label: "D (1.0)", value: 1 },
    { label: "F (0.0)", value: 0 },
  ],
  "100": [
    { label: "90-100 (A)", value: 95 },
    { label: "80-89 (B)", value: 85 },
    { label: "70-79 (C)", value: 75 },
    { label: "60-69 (D)", value: 65 },
    { label: "Below 60 (F)", value: 50 },
  ],
};

export function getGpaLabel(gpa: number, scale: GradingScale): { label: string; color: string } {
  if (scale === "10") {
    if (gpa >= 9) return { label: "Outstanding", color: "text-emerald-600" };
    if (gpa >= 8) return { label: "Excellent", color: "text-emerald-600" };
    if (gpa >= 7) return { label: "Good", color: "text-blue-600" };
    if (gpa >= 6) return { label: "Above Average", color: "text-blue-600" };
    if (gpa >= 5) return { label: "Average", color: "text-amber-600" };
    return { label: "Needs Improvement", color: "text-red-600" };
  }
  if (scale === "4") {
    if (gpa >= 3.7) return { label: "Dean's List", color: "text-emerald-600" };
    if (gpa >= 3.0) return { label: "Good Standing", color: "text-blue-600" };
    if (gpa >= 2.0) return { label: "Satisfactory", color: "text-amber-600" };
    return { label: "Academic Probation Risk", color: "text-red-600" };
  }
  if (gpa >= 90) return { label: "Excellent", color: "text-emerald-600" };
  if (gpa >= 80) return { label: "Good", color: "text-blue-600" };
  if (gpa >= 70) return { label: "Average", color: "text-amber-600" };
  return { label: "Below Average", color: "text-red-600" };
}

/**
 * Maximum documents that can be combined in one multi-document chat.
 *
 * Every selected document is concatenated into a single prompt, so this is a
 * direct bound on prompt size, cost and latency. Enforced in the request schema
 * (`/api/workspace/multi-chat`) and mirrored in MultiDocPicker so the user is
 * stopped at the limit instead of receiving a 400.
 */
export const MAX_MULTI_CHAT_DOCUMENTS = 10;
