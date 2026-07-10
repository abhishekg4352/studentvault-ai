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
