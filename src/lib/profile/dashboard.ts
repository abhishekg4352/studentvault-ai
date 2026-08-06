import type { StudentProfile } from "@/lib/supabase/types";

// ============================================================================
// Profile-driven dashboard registry.
// Renders completely different sections depending on the student's profile:
// school subjects vs college semester subjects vs exam prep vs placement prep.
// ============================================================================

export type ProfileLink = {
  label: string;
  href: string;
  icon: string;
  subtitle?: string;
};

export type ProfileSection = {
  id: string;
  title: string;
  subtitle: string;
  accent: "blue" | "violet" | "emerald" | "amber" | "rose";
  links: ProfileLink[];
};

export type ProfileSectionGrid = ProfileSection[];

// ---------------------------------------------------------------------------
// Subject maps
// ---------------------------------------------------------------------------

const SCHOOL_SUBJECTS: Record<string, string[]> = {
  "6": ["Mathematics", "Science", "English", "Social Science", "Second Language"],
  "7": ["Mathematics", "Science", "English", "Social Science", "Second Language"],
  "8": ["Mathematics", "Science", "English", "Social Science", "Second Language"],
  "9": ["Mathematics", "Physics & Chemistry", "Biology", "English", "Social Science"],
  "10": ["Mathematics", "Physics & Chemistry", "Biology", "English", "Social Science"],
  "11": ["Physics", "Chemistry", "Mathematics"],
  "12": ["Physics", "Chemistry", "Mathematics"],
};

const BRANCH_SUBJECTS: Record<string, string[]> = {
  CSE: ["Data Structures", "Operating Systems", "DBMS", "Computer Networks", "Software Engineering"],
  IT: ["Data Structures", "Operating Systems", "DBMS", "Computer Networks", "Web Technologies"],
  ECE: ["Signals & Systems", "Digital Electronics", "Microprocessors", "Communication Systems", "VLSI"],
  EEE: ["Control Systems", "Power Electronics", "Electrical Machines", "Digital Electronics", "Signals & Systems"],
  Mechanical: ["Thermodynamics", "Fluid Mechanics", "Machine Design", "Manufacturing", "Strength of Materials"],
  Civil: ["Structural Analysis", "Fluid Mechanics", "Geotechnical Engineering", "Surveying", "Concrete Technology"],
  Chemical: ["Fluid Mechanics", "Heat Transfer", "Mass Transfer", "Chemical Reaction Engineering", "Thermodynamics"],
  "AI & DS": ["Machine Learning", "Deep Learning", "Data Science", "Statistics", "Python"],
  Aerospace: ["Aerodynamics", "Flight Mechanics", "Propulsion", "Structures", "Controls"],
  "Computer Science": ["DSA", "Operating Systems", "DBMS", "Computer Networks", "Python"],
  Mathematics: ["Calculus", "Linear Algebra", "Probability", "Discrete Maths", "Statistics"],
  Physics: ["Classical Mechanics", "Electromagnetism", "Quantum Physics", "Thermodynamics", "Waves & Optics"],
  Chemistry: ["Organic Chemistry", "Inorganic Chemistry", "Physical Chemistry", "Analytical Chemistry"],
  Biology: ["Cell Biology", "Genetics", "Human Physiology", "Ecology", "Biochemistry"],
  Finance: ["Financial Accounting", "Corporate Finance", "Investment Banking", "Financial Modelling"],
  Marketing: ["Consumer Behaviour", "Brand Management", "Digital Marketing", "Market Research"],
  HR: ["Organizational Behaviour", "HR Analytics", "Talent Management", "Industrial Relations"],
  Operations: ["Supply Chain", "Operations Research", "Project Management", "Lean Six Sigma"],
  "Business Analytics": ["SQL & Excel", "Statistics", "Predictive Modelling", "Data Visualization"],
};

const DEFAULT_BRANCH_SUBJECTS = ["Core subjects", "Electives", "Lab courses", "Open electives"];

const EXAM_MODULES: Record<string, string[]> = {
  JEE: ["Physics", "Chemistry", "Mathematics", "Formula sheets", "Mock tests", "PYQs"],
  NEET: ["Physics", "Chemistry", "Biology", "NCERT deep-dive", "Mock tests", "PYQs"],
  GATE: ["Aptitude", "Core subject PYQs", "Formula sheets", "Mock tests"],
  CAT: ["Quant", "LR & DI", "VARC", "Mock tests", "Past papers"],
  UPSC: ["Current affairs", "History", "Polity", "Economics", "Geography", "Answer writing", "PYQs"],
  SSC: ["Quantitative Aptitude", "Reasoning", "English", "General Awareness", "PYQs"],
  Banking: ["Quant", "Reasoning", "English", "General Awareness", "Mock tests"],
  "State PSC": ["Current affairs", "History", "Geography", "Polity", "Essay & answer writing"],
};

const DEFAULT_EXAM_MODULES = ["Core prep", "Formula sheets", "Mock tests", "PYQs", "Study plan"];

const PLACEMENT_MODULES = [
  "DSA practice",
  "Operating Systems",
  "DBMS",
  "Computer Networks",
  "OOP",
  "Aptitude",
  "Mock interviews",
  "Resume builder",
];

// ---------------------------------------------------------------------------
// Section builders
// ---------------------------------------------------------------------------

function subjectSection(subjects: string[], extra: ProfileLink[]): ProfileSection {
  return {
    id: "subjects",
    title: "Your subjects",
    subtitle: "Organized by your profile",
    accent: "blue",
    links: [
      ...subjects.map((s) => ({
        label: s,
        icon: "BookOpen",
        subtitle: "Notes, questions & resources",
        href: "/vault",
      })),
      ...extra,
    ],
  };
}

export function getProfileSections(profile: StudentProfile | null): ProfileSectionGrid {
  if (!profile?.education_level) return [];

  switch (profile.education_level) {
    case "school": {
      const classKey = profile.class ?? "10";
      let subjects = SCHOOL_SUBJECTS[classKey] ?? SCHOOL_SUBJECTS["10"];
      if (["11", "12"].includes(classKey)) {
        if (profile.stream === "Commerce") {
          subjects = ["Accounts", "Business Studies", "Economics", "English"];
        } else if (profile.stream === "Arts") {
          subjects = ["History", "Political Science", "Geography", "English", "Elective"];
        } else {
          subjects =
            profile.stream_combination === "PCB"
              ? ["Physics", "Chemistry", "Biology"]
              : profile.stream_combination === "PCMB"
                ? ["Physics", "Chemistry", "Mathematics", "Biology"]
                : ["Physics", "Chemistry", "Mathematics"];
        }
      }

      return [
        subjectSection(subjects, [
          { label: "Homework & assignments", icon: "ListChecks", href: "/tasks", subtitle: "Track and complete" },
          { label: "Revision planner", icon: "CalendarClock", href: "/tools/pomodoro", subtitle: "Plan daily study blocks" },
        ]),
        {
          id: "board-prep",
          title: profile.class && Number(profile.class) >= 10 ? "Board exam prep" : "Exam prep",
          subtitle: [profile.board ?? "Your board", profile.medium].filter(Boolean).join(" · "),
          accent: "violet",
          links: [
            { label: "NCERT books & notes", icon: "FolderOpen", href: "/vault", subtitle: "Chapter-wise resources" },
            { label: "Sample papers", icon: "FileText", href: "/papers", subtitle: "Practice with previous papers" },
            { label: "PYQs", icon: "Trophy", href: "/papers", subtitle: "Past year questions" },
            { label: "Flashcards", icon: "Layers", href: "/workspace", subtitle: "Active recall" },
            { label: "AI tutor", icon: "Brain", href: "/chat", subtitle: "Ask anything, anytime" },
          ],
        },
        {
          id: "habits",
          title: "Study habits",
          subtitle: "Small daily wins",
          accent: "emerald",
          links: [
            { label: "Daily quiz", icon: "ListChecks", href: "/workspace", subtitle: "Test yourself" },
            { label: "Focus timer", icon: "Timer", href: "/tools/pomodoro", subtitle: "Stay in flow" },
            { label: "Attendance", icon: "CalendarCheck", href: "/tools/attendance", subtitle: "Never fall short" },
          ],
        },
      ];
    }

    case "college":
    case "diploma": {
      const subjects =
        BRANCH_SUBJECTS[profile.branch ?? ""] ??
        (profile.degree === "BCom"
          ? ["Financial Accounting", "Business Law", "Economics", "Taxation", "English"]
          : profile.degree === "MBA"
            ? ["Core management", "Specialization", "Case studies", "Projects"]
            : profile.degree === "MBBS"
              ? ["Anatomy", "Physiology", "Biochemistry", "Clinical subjects"]
              : DEFAULT_BRANCH_SUBJECTS);

      return [
        subjectSection(subjects, [
          { label: "Assignments", icon: "ListChecks", href: "/tasks", subtitle: "Deadlines & submissions" },
          { label: "Lab manuals", icon: "FlaskConical", href: "/vault", subtitle: "Practical guides" },
        ]),
        {
          id: "track",
          title: "Track your semester",
          subtitle: "Stay on top of your numbers",
          accent: "violet",
          links: [
            { label: "Attendance", icon: "CalendarCheck", href: "/tools/attendance", subtitle: "Classes you can miss" },
            { label: "GPA / CGPA", icon: "Calculator", href: "/tools/gpa", subtitle: "Semester performance" },
            { label: "Previous papers", icon: "FileText", href: "/papers", subtitle: `${profile.degree ?? "Degree"} question banks` },
            { label: "Projects", icon: "FolderOpen", href: "/workspace", subtitle: "Keep materials together" },
          ],
        },
        {
          id: "grow",
          title: "Level up",
          subtitle: "Beyond the syllabus",
          accent: "amber",
          links: [
            { label: "AI tutor", icon: "Brain", href: "/chat", subtitle: "Understand anything" },
            { label: "Resource vault", icon: "FolderOpen", href: "/vault", subtitle: "All your materials" },
            { label: "Focus timer", icon: "Timer", href: "/tools/pomodoro", subtitle: "Deep work sessions" },
          ],
        },
      ];
    }

    case "competitive": {
      const exam = profile.competitive_exam ?? "JEE";
      const modules = EXAM_MODULES[exam] ?? DEFAULT_EXAM_MODULES;
      return [
        {
          id: "exam-modules",
          title: `${exam} prep modules`,
          subtitle: "High-yield topics for your exam",
          accent: "rose",
          links: modules.map((m) => ({
            label: m,
            icon: m.includes("Mock") || m.includes("PYQ") ? "Trophy" : "BookOpen",
            subtitle: "Study material & practice",
            href: m.includes("Mock") || m.includes("PYQ") ? "/papers" : "/vault",
          })),
        },
        {
          id: "study-system",
          title: "Your study system",
          subtitle: "Consistency beats intensity",
          accent: "blue",
          links: [
            { label: "Daily targets", icon: "ListChecks", href: "/tasks", subtitle: "Plan each day" },
            { label: "Focus timer", icon: "Timer", href: "/tools/pomodoro", subtitle: "Pomodoro sessions" },
            { label: "AI tutor", icon: "Brain", href: "/chat", subtitle: "Doubt solving" },
            { label: "Formula sheets", icon: "Sigma", href: "/vault", subtitle: "Quick revision" },
          ],
        },
        {
          id: "mock-track",
          title: "Mocks & analysis",
          subtitle: "Measure and improve",
          accent: "violet",
          links: [
            { label: "Mock tests", icon: "Trophy", href: "/papers", subtitle: "Exam simulation" },
            { label: "Previous year papers", icon: "FileText", href: "/papers", subtitle: "Real questions" },
            { label: "Weak topics", icon: "Target", href: "/dashboard", subtitle: "Attack weak spots" },
          ],
        },
      ];
    }

    case "placement": {
      const domain = profile.placement_domain ?? "Software";
      return [
        {
          id: "placement-core",
          title: `${domain} interview prep`,
          subtitle: "The fundamentals recruiters test",
          accent: "blue",
          links: PLACEMENT_MODULES.map((m) => ({
            label: m,
            icon:
              m === "DSA practice"
                ? "Code2"
                : m === "Aptitude"
                  ? "Calculator"
                  : m === "Mock interviews"
                    ? "Users"
                    : m === "Resume builder"
                      ? "FileCheck"
                      : "Database",
            subtitle: "Concepts, questions & practice",
            href: m === "Mock interviews" ? "/chat" : m === "Resume builder" ? "/vault" : "/workspace",
          })),
        },
        {
          id: "daily-grind",
          title: "Daily grind",
          subtitle: "Consistent prep = offers",
          accent: "amber",
          links: [
            { label: "DSA problem of the day", icon: "Code2", href: "/workspace", subtitle: "One problem daily" },
            { label: "Company-wise questions", icon: "Briefcase", href: "/papers", subtitle: "Target specific companies" },
            { label: "Focus timer", icon: "Timer", href: "/tools/pomodoro", subtitle: "Deep work blocks" },
          ],
        },
        {
          id: "track-progress",
          title: "Track progress",
          subtitle: "Know where you stand",
          accent: "violet",
          links: [
            { label: "Attendance", icon: "CalendarCheck", href: "/tools/attendance", subtitle: "Eligibility checks" },
            { label: "Tasks & milestones", icon: "ListChecks", href: "/tasks", subtitle: "Prep milestones" },
            { label: "Resource vault", icon: "FolderOpen", href: "/vault", subtitle: "Notes & cheat sheets" },
          ],
        },
      ];
    }

    case "professional": {
      return [
        {
          id: "upskill",
          title: "Upskill & grow",
          subtitle: "Stay sharp in your field",
          accent: "emerald",
          links: [
            { label: "Learning workspace", icon: "BookOpen", href: "/workspace", subtitle: "Courses, PDFs & notes" },
            { label: "AI tutor", icon: "Brain", href: "/chat", subtitle: "Learn anything faster" },
            { label: "Resource vault", icon: "FolderOpen", href: "/vault", subtitle: "Your knowledge base" },
          ],
        },
        {
          id: "career",
          title: "Career corner",
          subtitle: "Level up professionally",
          accent: "blue",
          links: [
            { label: "Projects & portfolio", icon: "FolderOpen", href: "/workspace", subtitle: "Show your work" },
            { label: "Resume materials", icon: "FileCheck", href: "/vault", subtitle: "Keep it updated" },
            { label: "Focus timer", icon: "Timer", href: "/tools/pomodoro", subtitle: "Learning in flow" },
          ],
        },
      ];
    }

    default:
      return [];
  }
}
