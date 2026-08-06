import type { StudentProfile } from "@/lib/supabase/types";

// ============================================================================
// Student profile domain — option lists, labels, and context builders that
// drive the onboarding wizard, the adaptive dashboard, and the AI tutor.
// ============================================================================

export type EducationLevel =
  | "school"
  | "diploma"
  | "college"
  | "competitive"
  | "placement"
  | "professional";

export interface EducationLevelMeta {
  value: EducationLevel;
  label: string;
  short: string;
  description: string;
}

export const EDUCATION_LEVELS: EducationLevelMeta[] = [
  { value: "school", label: "School Student", short: "School", description: "Class 6–12, board & stream" },
  { value: "diploma", label: "Diploma Student", short: "Diploma", description: "Polytechnic & vocational" },
  { value: "college", label: "College Student", short: "College", description: "Degree, university & semester" },
  { value: "competitive", label: "Competitive Exam Aspirant", short: "Exam Aspirant", description: "JEE, NEET, UPSC, GATE…" },
  { value: "placement", label: "Placement Preparation", short: "Placement", description: "DSA, aptitude, interviews" },
  { value: "professional", label: "Working Professional", short: "Professional", description: "Upskilling & career growth" },
];

export const CLASSES = ["6", "7", "8", "9", "10", "11", "12"];

export const BOARDS = ["CBSE", "ICSE", "State Board", "IB", "IGCSE"];

export const MEDIUMS = [
  "English",
  "Hindi",
  "Telugu",
  "Tamil",
  "Kannada",
  "Malayalam",
  "Marathi",
  "Others",
];

export const STREAMS = ["Science", "Commerce", "Arts"];

export const STREAM_COMBINATIONS = ["PCM", "PCB", "PCMB"];

export const DEGREES = [
  "BTech",
  "BE",
  "BCA",
  "BSc",
  "BCom",
  "BA",
  "MBBS",
  "BDS",
  "BPharm",
  "MBA",
  "MCA",
  "MSc",
  "MTech",
  "Others",
];

/** Degree → sensible branch options. Grouped so the wizard can adapt. */
export const BRANCHES_BY_DEGREE: Record<string, string[]> = {
  BTech: ["CSE", "IT", "ECE", "EEE", "Mechanical", "Civil", "Chemical", "AI & DS", "Aerospace", "Others"],
  BE: ["CSE", "IT", "ECE", "EEE", "Mechanical", "Civil", "Chemical", "AI & DS", "Aerospace", "Others"],
  MTech: ["CSE", "ECE", "EEE", "Mechanical", "Civil", "AI & DS", "Others"],
  BCA: ["General", "Data Science", "AI & ML", "Cloud Computing", "Others"],
  MCA: ["General", "Data Science", "AI & ML", "Others"],
  BSc: ["Computer Science", "Mathematics", "Physics", "Chemistry", "Biology", "Nursing", "Others"],
  MSc: ["Computer Science", "Mathematics", "Physics", "Chemistry", "Biology", "Others"],
  BCom: ["General", "Accounting", "Finance", "Banking", "Taxation", "Others"],
  MBA: ["Finance", "Marketing", "HR", "Operations", "Business Analytics", "Others"],
  BPharm: ["Pharmaceutics", "Pharmacology", "Pharmacy Practice", "Others"],
};

export const DEFAULT_BRANCHES = ["CSE", "IT", "ECE", "EEE", "Mechanical", "Civil", "Others"];

export const SEMESTERS = ["1", "2", "3", "4", "5", "6", "7", "8"];

export const COMPETITIVE_EXAMS = [
  "JEE",
  "NEET",
  "GATE",
  "CAT",
  "UPSC",
  "SSC",
  "Banking",
  "State PSC",
  "Others",
];

export const PLACEMENT_DOMAINS = [
  "Software",
  "Core Engineering",
  "Data Science",
  "Consulting",
  "Product Management",
  "Others",
];

export const LANGUAGES = MEDIUMS;

export const DIPLOMA_STREAMS = [
  "Computer Science / IT",
  "Electronics",
  "Electrical",
  "Mechanical",
  "Civil",
  "Others",
];

export type ProfileInput = Partial<StudentProfile> & { education_level: string };

// ============================================================================
// Label helpers
// ============================================================================

export function describeProfile(p: Pick<StudentProfile, "education_level"> & Partial<StudentProfile>): string {
  switch (p.education_level) {
    case "school": {
      const parts = [
        p.class ? `Class ${p.class}` : "School",
        p.board,
        p.medium,
        p.stream === "Science" && p.stream_combination ? `${p.stream} (${p.stream_combination})` : p.stream,
      ].filter(Boolean);
      return parts.join(" · ");
    }
    case "college":
    case "diploma": {
      const parts = [
        p.degree ?? (p.education_level === "diploma" ? "Diploma" : "College"),
        p.branch,
        p.semester ? `Sem ${p.semester}` : undefined,
        p.university,
      ].filter(Boolean) as string[];
      return parts.join(" · ");
    }
    case "competitive":
      return p.competitive_exam ? `${p.competitive_exam} Aspirant` : "Exam Aspirant";
    case "placement":
      return p.placement_domain ? `Placement Prep · ${p.placement_domain}` : "Placement Prep";
    case "professional":
      return "Working Professional";
    default:
      return "Student";
  }
}

/** Short chip label for sidebars / headers, e.g. "Class 10 · CBSE". */
export function shortProfileLabel(p: Partial<StudentProfile>): string {
  if (!p.education_level) return "Set up your profile";
  switch (p.education_level) {
    case "school":
      return [p.class ? `Class ${p.class}` : "School", p.board].filter(Boolean).join(" · ");
    case "college":
    case "diploma":
      return [p.degree, p.branch, p.semester ? `Sem ${p.semester}` : undefined].filter(Boolean).join(" · ") || "College Student";
    case "competitive":
      return `${p.competitive_exam ?? "Exam"} Aspirant`;
    case "placement":
      return `${p.placement_domain ?? "Placement"} Prep`;
    case "professional":
      return "Working Professional";
    default:
      return "Student";
  }
}

/** A one-line profile description injected into the AI tutor's system prompt. */
export function tutorContext(p: Partial<StudentProfile> | null | undefined): string | null {
  if (!p?.education_level) return null;

  switch (p.education_level) {
    case "school":
      return `You are teaching a ${[p.board, `Class ${p.class}`, p.stream, p.stream_combination]
        .filter(Boolean)
        .join(" ")} student${p.medium ? ` (${p.medium} medium)` : ""}. Explain concepts at the right depth for their class, link to their board's syllabus, and keep language clear and friendly.`;
    case "college":
      return `You are teaching a ${[p.degree, p.branch, p.semester ? `Semester ${p.semester}` : undefined, p.university]
        .filter(Boolean)
        .join(" ")} student. Reference their branch and semester level of coursework, and ground answers in engineering/degree fundamentals.`;
    case "diploma":
      return `You are teaching a diploma student${p.branch ? ` in ${p.branch}` : ""}. Use practical, hands-on explanations and relate theory to workshop/lab context.`;
    case "competitive":
      return `You are helping a ${p.competitive_exam ?? ""} aspirant. Structure answers for exam-style depth, emphasize high-yield topics and common pitfalls, and keep responses exam-focused.`;
    case "placement":
      return `You are helping a student preparing for ${p.placement_domain ?? "placement"} roles. Prioritize interview-relevant depth, DSA/coding or domain fundamentals, and recruiter-friendly explanations.`;
    case "professional":
      return `You are helping a working professional upskill. Keep answers practical, industry-focused, and time-efficient for someone learning alongside a job.`;
    default:
      return null;
  }
}

/**
 * Full "STUDENT PROFILE" block to inject into an AI system prompt.
 * Returns null when there's no profile to inject. Shared by the general chat
 * route and the document tutor so both teach at the student's level.
 */
export function buildStudentContextBlock(
  p: Partial<StudentProfile> | null | undefined
): string | null {
  const ctx = tutorContext(p);
  if (!ctx) return null;
  return `STUDENT PROFILE (always adapt to this student):\n${ctx}\nKeep examples, difficulty, and depth appropriate to their level.`;
}
