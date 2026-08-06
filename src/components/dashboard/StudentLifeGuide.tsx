"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  GraduationCap,
  IndianRupee,
  Layers,
  GitCompareArrows,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Route,
  Search,
  X,
  School,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { RoleInfo } from "@/types/roles";

type StageId = "after10" | "after12" | "btech";
type GoalId = "software" | "data" | "core" | "startup" | "government";

interface TimelinePhase {
  phase: string;
  items: string[];
}

interface GuideEntry {
  path: string[];
  timeline: TimelinePhase[];
  focus: string[];
  skills: { hard: string[]; soft: string[] };
  exams: string[];
  actions: string[];
  resources: { name: string; note: string; url?: string }[];
  pitfalls: string[];
  outlook: { roles: string[]; salary: string; growth: string };
}

const stages: Array<{ id: StageId; label: string; icon: typeof School }> = [
  { id: "after10", label: "After 10th", icon: School },
  { id: "after12", label: "After 12th", icon: BookOpenCheck },
  { id: "btech", label: "B.Tech", icon: GraduationCap },
];

const goals: Array<{ id: GoalId; label: string; blurb: string }> = [
  { id: "software", label: "Software Engineer", blurb: "Build products & systems" },
  { id: "data", label: "AI / Data Science", blurb: "Work with models & data" },
  { id: "core", label: "Core Engineering", blurb: "Machines, circuits & infra" },
  { id: "startup", label: "Founder / Product", blurb: "Create something new" },
  { id: "government", label: "Govt / PSU", blurb: "Stable public service roles" },
];

const guide: Record<StageId, Record<GoalId, GuideEntry>> = {
  // =====================================================================
  // AFTER 10TH
  // =====================================================================
  after10: {
    software: {
      path: ["Class 11-12: PCM", "Entrance prep", "B.Tech CSE/IT", "Projects + internships"],
      timeline: [
        { phase: "Class 11", items: ["Lock PCM seriously", "Start Python or C++ basics", "Build a 30-day coding streak"] },
        { phase: "Class 12", items: ["Balance boards + JEE/CET prep", "Ship 2 small projects", "Mock tests every month"] },
        { phase: "Admission", items: ["Apply to CSE/IT programs", "Prepare for college + placement from day 1"] },
      ],
      focus: ["Maths", "Physics basics", "Coding fundamentals", "Problem solving"],
      skills: {
        hard: ["Python or C++", "Basic data structures", "Git basics"],
        soft: ["Consistency", "Explaining code to others", "Asking good questions"],
      },
      exams: ["JEE Main", "State CET", "Private university entrance"],
      actions: ["Choose PCM", "Start Python or C++", "Build small apps", "Track chapters weekly"],
      resources: [
        { name: "NCERT Maths + RD Sharma", note: "Builds the algebra base JEE and coding both need", url: "https://ncert.nic.in/" },
        { name: "Automate the Boring Stuff (Python)", note: "Free, project-first intro to real coding", url: "https://automatetheboringstuff.com" },
        { name: "CodeChef / HackerRank beginner tracks", note: "Turns theory into daily practice", url: "https://www.codechef.com" },
        { name: "3Blue1Brown (YouTube)", note: "Makes the math you'll need intuitive", url: "https://www.youtube.com/@3blue1brown" },
      ],
      pitfalls: [
        "Ignoring board percentage — CGPA still matters for admissions",
        "Buying 5 coaching series and finishing none",
        "Waiting for college to 'start coding'",
      ],
      outlook: {
        roles: ["SDE", "Full-stack Developer", "DevOps Engineer"],
        salary: "₹6–25 LPA",
        growth: "Very high demand",
      },
    },
    data: {
      path: ["Class 11-12: PCM", "B.Tech CSE/AI/Data Science", "Statistics + ML", "Portfolio"],
      timeline: [
        { phase: "Class 11", items: ["Maths non-negotiable", "Learn Python", "Play with spreadsheets & graphs"] },
        { phase: "Class 12", items: ["Probability & statistics basics", "One data project (e.g. analysis of a topic you love)", "Keep up coding daily"] },
        { phase: "Admission", items: ["Target CSE / AI / DS programs", "Join a data community early"] },
      ],
      focus: ["Maths", "Statistics", "Python", "Data visualization"],
      skills: {
        hard: ["Python", "pandas basics", "Excel + charts"],
        soft: ["Curiosity", "Storytelling with data", "Note-taking"],
      },
      exams: ["JEE Main", "State CET", "University entrance"],
      actions: ["Choose PCM", "Learn Python", "Practice algebra", "Make one data project"],
      resources: [
        { name: "Khan Academy — Statistics", note: "Free and structured, the exact foundation you need", url: "https://www.khanacademy.org/math/statistics-probability" },
        { name: "Python for Everybody (freeCodeCamp)", note: "Gentle first coding course", url: "https://www.freecodecamp.org/learn/scientific-computing-with-python/" },
        { name: "Kaggle Learn", note: "Beginner micro-courses with real datasets", url: "https://www.kaggle.com/learn" },
        { name: "Storytelling with Data (book)", note: "How to make findings actually useful", url: "https://www.storytellingwithdata.com" },
      ],
      pitfalls: [
        "Diving into deep learning before basic statistics",
        "Only watching tutorials, never analysing a real dataset",
        "Ignoring English/writing — data roles are communication-heavy",
      ],
      outlook: {
        roles: ["Data Scientist", "ML Engineer", "Data Analyst"],
        salary: "₹8–30 LPA",
        growth: "Explosive",
      },
    },
    core: {
      path: ["Class 11-12: PCM", "B.Tech Mechanical/ECE/Civil/etc.", "Labs + internships", "GATE or industry"],
      timeline: [
        { phase: "Class 11", items: ["Physics & chemistry depth", "Attend college fairs / open days", "Watch lab demonstrations online"] },
        { phase: "Class 12", items: ["Crack JEE/CET for a core branch", "Explore 4-5 branches seriously", "Pick up a drawing/CAD interest"] },
        { phase: "Admission", items: ["Join labs early", "Find a mentor in the branch"] },
      ],
      focus: ["Physics", "Maths", "Engineering drawing", "Practical experiments"],
      skills: {
        hard: ["Physics problem solving", "CAD/3D modelling", "Lab measurement skills"],
        soft: ["Hands-on patience", "Teamwork in projects", "Technical reading"],
      },
      exams: ["JEE Main", "State CET", "Diploma lateral entry"],
      actions: ["Choose PCM", "Strengthen physics", "Explore branches", "Visit college labs/videos"],
      resources: [
        { name: "HC Verma — Concepts of Physics", note: "The classic for building real understanding", url: "https://www.google.com/search?q=HC+Verma+Concepts+of+Physics" },
        { name: "National Digital Library of India", note: "Free engineering lectures & old papers", url: "https://ndl.iitkgp.ac.in" },
        { name: "Fusion 360 / AutoCAD student licence", note: "Start 3D modelling while you still have time", url: "https://www.autodesk.com/education/educators" },
        { name: "Branch-exploration YouTube tours", note: "See actual labs before you choose", url: "https://www.youtube.com/results?search_query=engineering+branch+tour" },
      ],
      pitfalls: [
        "Choosing a branch on 'friends' opinions' alone",
        "Skipping drawing/CAD because it feels old-school",
        "Underestimating chemistry until 12th boards",
      ],
      outlook: {
        roles: ["Core Engineer", "R&D Engineer", "PSU Engineer"],
        salary: "₹5–15 LPA (PSU higher)",
        growth: "Steady & stable",
      },
    },
    startup: {
      path: ["Class 11-12: any strong stream", "Degree + product skills", "Build MVPs", "Launch + iterate"],
      timeline: [
        { phase: "Class 11", items: ["Pick a stream you can genuinely score in", "Learn no-code or basic coding", "Document one hobby project"] },
        { phase: "Class 12", items: ["Study how real products make money", "Talk to 5 founders (online counts)", "Launch something tiny"] },
        { phase: "Admission", items: ["Choose a degree with flexibility", "Join the entrepreneurship cell day one"] },
      ],
      focus: ["Communication", "Basic coding", "Business basics", "Design thinking"],
      skills: {
        hard: ["No-code / web basics", "Spreadsheets & unit economics", "Basic design"],
        soft: ["Pitching", "Resilience", "Selling"],
      },
      exams: ["CUET", "JEE/CET if technical", "College-specific entrance"],
      actions: ["Pick a stream you can score in", "Learn no-code or coding", "Study real products", "Start a tiny project"],
      resources: [
        { name: "Y Combinator Startup School", note: "Free videos from the most famous accelerator", url: "https://www.startupschool.org" },
        { name: "Million Dollar Weekend (book)", note: "A weekend-first approach to validating ideas", url: "https://www.milliondollarweekend.com" },
        { name: "Figma / Canva", note: "Prototype anything visually in an afternoon", url: "https://www.figma.com" },
        { name: "Your college's E-cell", note: "Free mentorship, contests and peers" },
      ],
      pitfalls: [
        "Chasing 'the perfect idea' instead of shipping",
        "Building for months without showing anyone",
        "Ignoring money basics — revenue is the only real validation",
      ],
      outlook: {
        roles: ["Founder", "Product Manager", "Indie Builder"],
        salary: "Variable — uncapped",
        growth: "High risk, high reward",
      },
    },
    government: {
      path: ["Class 11-12", "Graduation", "Exam-focused preparation", "Service or PSU role"],
      timeline: [
        { phase: "Class 11", items: ["Choose a scoring stream", "Start reading a newspaper daily", "Build a 2-hour study routine"] },
        { phase: "Class 12", items: ["Keep boards high (eligibility cutoffs)", "Decide target: NDA / SSC / banking track", "Begin aptitude practice"] },
        { phase: "Graduation", items: ["Pick a degree that keeps options open", "Start a target exam seriously"] },
      ],
      focus: ["Maths", "Reasoning", "English", "General awareness"],
      skills: {
        hard: ["Aptitude & quant speed", "Essay/letter writing", "GK + current affairs"],
        soft: ["Discipline", "Patience over years", "Stress management"],
      },
      exams: ["NDA", "SSC later", "Banking later", "UPSC later"],
      actions: ["Choose a scoring stream", "Read news daily", "Practice aptitude", "Build a study routine"],
      resources: [
        { name: "NCERT Social Science + Polity", note: "The quiet foundation for GK and essays", url: "https://ncert.nic.in/" },
        { name: "Daily newspaper + monthly current affairs", note: "30 minutes a day compounds massively", url: "https://www.thehindu.com" },
        { name: "RS Aggarwal Quantitative Aptitude", note: "The standard reasoning/quant workbook", url: "https://www.google.com/search?q=RS+Aggarwal+Quantitative+Aptitude" },
        { name: "Exam-focused mock test platforms", note: "Attempt one mock weekly from Class 12", url: "https://testbook.com" },
      ],
      pitfalls: [
        "Hoping to 'prepare later' — aptitude needs years, not weeks",
        "Preparing for 5 exams at once and clearing none",
        "Ignoring English; it filters out more students than maths",
      ],
      outlook: {
        roles: ["IAS/IPS/IFS", "PSU Engineer", "Bank PO"],
        salary: "Stable + benefits",
        growth: "Lifetime security",
      },
    },
  },

  // =====================================================================
  // AFTER 12TH
  // =====================================================================
  after12: {
    software: {
      path: ["B.Tech CSE/IT or BCA", "DSA + web dev", "Internships", "Product companies"],
      timeline: [
        { phase: "Year 1", items: ["Nail programming basics", "Learn Git + GitHub", "Do 100 small problems"] },
        { phase: "Year 2", items: ["DSA seriously", "Build 2 full-stack projects", "First hackathon"] },
        { phase: "Year 3-4", items: ["Internships (even unpaid ones count)", "Clean portfolio + resume", "Placement prep"] },
      ],
      focus: ["DSA", "Web development", "Git/GitHub", "System basics"],
      skills: {
        hard: ["Java/C++ or JS", "SQL", "REST APIs"],
        soft: ["Debugging discipline", "Code review etiquette", "Explaining trade-offs"],
      },
      exams: ["JEE Main", "State CET", "CUET/BCA entrance"],
      actions: ["Compare CSE/IT/BCA options", "Start DSA", "Build portfolio", "Apply for internships early"],
      resources: [
        { name: "Striver's DSA sheet", note: "The most-used interview roadmap in India", url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/" },
        { name: "The Odin Project", note: "Free full-stack path with real projects", url: "https://www.theodinproject.com" },
        { name: "CS50 (Harvard)", note: "Fixes the gaps most self-taught devs have", url: "https://cs50.harvard.edu/x/" },
        { name: "LeetCode top-100", note: "One problem a day from day one", url: "https://leetcode.com" },
      ],
      pitfalls: [
        "Comparing yourself to seniors with 3 extra years",
        "Doing tutorials without ever finishing a project",
        "Neglecting CGPA — it still gates top companies",
      ],
      outlook: {
        roles: ["SDE", "Full-stack Developer", "DevOps Engineer"],
        salary: "₹6–25 LPA",
        growth: "Very high demand",
      },
    },
    data: {
      path: ["B.Tech AI/DS/CSE or B.Sc Data", "Python + SQL", "ML projects", "Data/AI roles"],
      timeline: [
        { phase: "Year 1", items: ["Python + SQL fluency", "Linear algebra refresher", "First EDA notebook"] },
        { phase: "Year 2", items: ["Statistics & probability", "2 ML projects end-to-end", "Kaggle competition"] },
        { phase: "Year 3-4", items: ["Internship or research", "Deploy a model (API/dashboard)", "Build a portfolio site"] },
      ],
      focus: ["Python", "SQL", "Statistics", "Machine learning"],
      skills: {
        hard: ["pandas/NumPy", "scikit-learn", "SQL window functions", "Model evaluation"],
        soft: ["Business framing", "Visual storytelling", "Reproducibility"],
      },
      exams: ["JEE Main", "State CET", "CUET", "University entrance"],
      actions: ["Choose AI/DS/CSE if possible", "Learn pandas", "Do Kaggle-style projects", "Track math gaps"],
      resources: [
        { name: "Kaggle Learn + competitions", note: "The fastest way to learn by doing", url: "https://www.kaggle.com/learn" },
        { name: "StatQuest (YouTube)", note: "Makes statistics genuinely intuitive", url: "https://www.youtube.com/@statquest" },
        { name: "Hands-On ML (Aurélien Géron)", note: "The single most recommended ML book", url: "https://github.com/ageron/handson-ml3" },
        { name: "SQL for Data Science (Coursera)", note: "SQL is the actual day job of most data roles", url: "https://www.coursera.org/learn/sql-for-data-science" },
      ],
      pitfalls: [
        "Skipping math because 'pandas does it'",
        "Collecting certificates instead of projects",
        "Not practising SQL until interviews",
      ],
      outlook: {
        roles: ["Data Scientist", "ML Engineer", "Data Analyst"],
        salary: "₹8–30 LPA",
        growth: "Explosive",
      },
    },
    core: {
      path: ["B.Tech core branch", "Strong labs", "Internships/apprenticeship", "Industry or GATE"],
      timeline: [
        { phase: "Year 1", items: ["Master the branch fundamentals", "Learn one CAD/simulation tool", "Join a project club"] },
        { phase: "Year 2", items: ["Lab projects beyond coursework", "Summer internship search", "Attend industry talks"] },
        { phase: "Year 3-4", items: ["Deep internship or core research", "Decide GATE vs industry", "Solve GATE papers if targeting PSUs"] },
      ],
      focus: ["Branch fundamentals", "CAD/tools", "Labs", "Aptitude"],
      skills: {
        hard: ["One simulation/CAD tool", "Technical drawing", "Data analysis for experiments"],
        soft: ["Hands-on problem solving", "Report writing", "Lab safety discipline"],
      },
      exams: ["JEE Main", "State CET", "Private entrance"],
      actions: ["Shortlist branches", "Check placement stats", "Learn one branch tool", "Plan internships"],
      resources: [
        { name: "National Digital Library of India", note: "Free core-engineering lectures and papers", url: "https://ndl.iitkgp.ac.in" },
        { name: "GATE previous-year papers", note: "Best free practice even if you target industry", url: "https://gate.iitk.ac.in/" },
        { name: "University tool tutorials (YouTube)", note: "CAD/FEA/simulation skills employers actually ask about", url: "https://www.youtube.com/results?search_query=CAD+FEA+simulation+tutorial" },
        { name: "LinkedIn alumni network", note: "Ask seniors exactly what your branch is really like", url: "https://www.linkedin.com" },
      ],
      pitfalls: [
        "Picking a branch purely on 'highest placement' hype",
        "Never touching a tool until the placement interview",
        "Ignoring labs in favour of rote theory",
      ],
      outlook: {
        roles: ["Core Engineer", "R&D Engineer", "PSU Engineer"],
        salary: "₹5–15 LPA (PSU higher)",
        growth: "Steady & stable",
      },
    },
    startup: {
      path: ["Degree", "Product + sales skills", "Prototype", "Incubator or funding"],
      timeline: [
        { phase: "Year 1", items: ["Pick a flexible degree", "Learn to ship (no-code or code)", "Join the E-cell"] },
        { phase: "Year 2", items: ["Validate one real problem", "Build an MVP", "Get first users"] },
        { phase: "Year 3-4", items: ["Incubator / hackathons", "Pitch events", "Decide full-time vs job first"] },
      ],
      focus: ["Market research", "Product building", "Finance basics", "Networking"],
      skills: {
        hard: ["Prototyping (Figma/no-code)", "Unit economics", "Basic analytics"],
        soft: ["Selling", "Storytelling", "Handling rejection"],
      },
      exams: ["CUET", "Management/college entrance", "JEE/CET if tech"],
      actions: ["Pick a useful degree", "Build an MVP", "Talk to users", "Join college clubs"],
      resources: [
        { name: "Y Combinator Startup School", note: "Free, world-class founder curriculum", url: "https://www.startupschool.org" },
        { name: "Million Dollar Weekend", note: "Validate a product idea in a single weekend", url: "https://www.milliondollarweekend.com" },
        { name: "College incubators & E-cells", note: "Grants, mentors and fellow builders on campus" },
        { name: "Lean Startup (book)", note: "The build-measure-learn loop you'll live by", url: "https://theleanstartup.com" },
      ],
      pitfalls: [
        "Falling in love with the solution, not the problem",
        "Quitting studies 'to be a founder' with zero traction",
        "Never charging users — free feedback isn't validation",
      ],
      outlook: {
        roles: ["Founder", "Product Manager", "Indie Builder"],
        salary: "Variable — uncapped",
        growth: "High risk, high reward",
      },
    },
    government: {
      path: ["Graduation", "Aptitude + GK", "Target exam track", "Government role"],
      timeline: [
        { phase: "Year 1", items: ["Choose a degree with exam flexibility", "Start daily newspaper habit", "Aptitude weekly"] },
        { phase: "Year 2", items: ["Pick one target exam", "Mock tests monthly", "Make current-affairs notes"] },
        { phase: "Year 3-4", items: ["Full mocks every week", "Apply across eligible exams", "Interview/SSB practice"] },
      ],
      focus: ["Reasoning", "Quant", "English", "Current affairs"],
      skills: {
        hard: ["Speed arithmetic", "Essay & précis writing", "GK depth"],
        soft: ["Consistency over years", "Focus under pressure", "Ethics & integrity mindset"],
      },
      exams: ["NDA", "SSC", "Banking", "Railways", "UPSC later"],
      actions: ["Choose graduation wisely", "Start aptitude", "Make current affairs notes", "Attempt mock tests"],
      resources: [
        { name: "RS Aggarwal + Lucent GK", note: "The twin pillars of most government exams", url: "https://www.google.com/search?q=RS+Aggarwal+Lucent+GK" },
        { name: "Daily newspaper", note: "30 minutes/day is the single best GK habit", url: "https://www.thehindu.com" },
        { name: "Previous-year papers of your target", note: "Pattern beats volume — analyse what's asked" },
        { name: "PIB + government websites", note: "Free, accurate current-affairs source", url: "https://www.pib.gov.in" },
      ],
      pitfalls: [
        "Collecting study material instead of finishing mocks",
        "Switching target exams every few months",
        "Underestimating the interview/essay stage",
      ],
      outlook: {
        roles: ["IAS/IPS/IFS", "PSU Engineer", "Bank PO"],
        salary: "Stable + benefits",
        growth: "Lifetime security",
      },
    },
  },

  // =====================================================================
  // B.TECH
  // =====================================================================
  btech: {
    software: {
      path: ["DSA", "Projects", "Internships", "Placements or startups"],
      timeline: [
        { phase: "Year 1", items: ["Programming fluency", "DSA fundamentals", "One language deeply"] },
        { phase: "Year 2", items: ["DSA + CS core subjects", "2 full-stack projects", "First internship hunt"] },
        { phase: "Year 3", items: ["Internship (product company preferred)", "System design basics", "Resume + referrals"] },
        { phase: "Year 4", items: ["Placement season", "Off-campus drives weekly", "Negotiate + decide"] },
      ],
      focus: ["DSA", "Backend/frontend", "Databases", "CS fundamentals"],
      skills: {
        hard: ["One strong language", "SQL + one DB", "REST/gRPC", "Cloud basics"],
        soft: ["Systematic debugging", "Interview communication", "Team collaboration"],
      },
      exams: ["Placement tests", "Off-campus drives", "GATE optional"],
      actions: ["Solve 3-5 DSA problems weekly", "Ship one project", "Write a resume", "Apply every week"],
      resources: [
        { name: "Striver's DSA sheet", note: "The de-facto interview roadmap", url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/" },
        { name: "CS50 / NPTEL OS-DBMS-Networks", note: "Fill the CS-core gaps placements test", url: "https://nptel.ac.in" },
        { name: "LeetCode weekly contests", note: "Pressure-test yourself like real interviews", url: "https://leetcode.com/contest/" },
        { name: "System Design Primer (GitHub)", note: "For the senior rounds and off-campus interviews", url: "https://github.com/donnemartin/system-design-primer" },
      ],
      pitfalls: [
        "Starting DSA in 3rd year — it needs 18 months",
        "Applying only in placement season",
        "Ignoring referral culture; cold applications rarely work",
      ],
      outlook: {
        roles: ["SDE", "Full-stack Developer", "DevOps Engineer"],
        salary: "₹8–30 LPA",
        growth: "Very high demand",
      },
    },
    data: {
      path: ["Python + SQL", "ML basics", "Domain projects", "AI/Data roles"],
      timeline: [
        { phase: "Year 1", items: ["Python + SQL fluent", "Linear algebra & stats refresh", "First EDA"] },
        { phase: "Year 2", items: ["ML algorithms hands-on", "2 end-to-end projects", "Kaggle competition"] },
        { phase: "Year 3", items: ["Internship / research", "Model deployment + MLOps basics", "Portfolio site"] },
        { phase: "Year 4", items: ["Placement season", "Case-study prep (business framing)", "Negotiate offers"] },
      ],
      focus: ["Statistics", "ML", "SQL", "Model evaluation"],
      skills: {
        hard: ["scikit-learn/TensorFlow", "Feature engineering", "SQL", "Model deployment"],
        soft: ["Framing business problems", "Presenting insights", "Documentation"],
      },
      exams: ["Placement tests", "GATE DA/CS optional", "Internship tests"],
      actions: ["Build 2 data projects", "Learn SQL deeply", "Practice notebooks", "Explain projects clearly"],
      resources: [
        { name: "Hands-On ML (Géron)", note: "The one ML book that covers practice, not just theory", url: "https://github.com/ageron/handson-ml3" },
        { name: "Kaggle competitions", note: "Leaderboard pressure forces real skill", url: "https://www.kaggle.com/competitions" },
        { name: "StatQuest / Intuitive ML (YouTube)", note: "Concept clarity for interviews", url: "https://www.youtube.com/@statquest" },
        { name: "NeetCode ML interview questions", note: "Exactly what AI placement rounds ask", url: "https://neetcode.io" },
      ],
      pitfalls: [
        "Tuning models without understanding metrics",
        "Having projects you can't explain deeply",
        "Skipping SQL & stats — the actual filters",
      ],
      outlook: {
        roles: ["Data Scientist", "ML Engineer", "Data Analyst"],
        salary: "₹10–35 LPA",
        growth: "Explosive",
      },
    },
    core: {
      path: ["Branch depth", "Tools + labs", "Internships", "Core jobs/GATE/PSU"],
      timeline: [
        { phase: "Year 1", items: ["Strong fundamentals", "Learn one CAD/simulation tool", "Join a project club"] },
        { phase: "Year 2", items: ["Lab projects", "Summer internship", "Technical society leadership"] },
        { phase: "Year 3", items: ["Core internship", "Decide GATE vs industry", "GATE papers if PSU target"] },
        { phase: "Year 4", items: ["Placement + PSU exams", "Capstone project showcase", "Accept best offer"] },
      ],
      focus: ["Core subjects", "Industrial tools", "Aptitude", "Technical interviews"],
      skills: {
        hard: ["One analysis tool (Ansys/MATLAB/etc.)", "Technical drawing", "Lab instrumentation"],
        soft: ["Root-cause thinking", "Field communication", "Safety discipline"],
      },
      exams: ["GATE", "PSU exams", "Campus placement"],
      actions: ["Pick 3 core subjects", "Learn one tool", "Find internships", "Solve previous GATE questions"],
      resources: [
        { name: "GATE academy + previous papers", note: "GATE prep doubles as placement prep", url: "https://gate.iitk.ac.in/" },
        { name: "NPTEL core courses", note: "Free, professor-grade depth in every branch", url: "https://nptel.ac.in" },
        { name: "Tool mastery (MATLAB/Ansys/CAD)", note: "Tools are the 'coding' of core engineering", url: "https://www.mathworks.com" },
        { name: "PSU exam notifications", note: "Track NTPC/BHEL/ISRO etc. application windows", url: "https://www.psus.in" },
      ],
      pitfalls: [
        "Treating labs as time to copy reports",
        "Starting GATE prep in final year",
        "Ignoring aptitude — it decides core interviews too",
      ],
      outlook: {
        roles: ["Core Engineer", "R&D Engineer", "PSU Engineer"],
        salary: "₹6–18 LPA (PSU higher)",
        growth: "Steady & stable",
      },
    },
    startup: {
      path: ["Problem discovery", "MVP", "Users", "Revenue/funding"],
      timeline: [
        { phase: "Year 1", items: ["Pick a problem domain", "Learn to ship fast (no-code or code)", "Join E-cell"] },
        { phase: "Year 2", items: ["Interview 30 potential users", "Build MVP", "First 10 users"] },
        { phase: "Year 3", items: ["Incubator/hackathons", "Get paying users or waitlist", "Pitch competitions"] },
        { phase: "Year 4", items: ["Fundraise or revenue path", "Decide job-first vs full-time founder"] },
      ],
      focus: ["Product", "Tech stack", "Sales", "Operations"],
      skills: {
        hard: ["Prototyping", "Analytics", "Unit economics"],
        soft: ["User interviewing", "Pitching", "Relentless iteration"],
      },
      exams: ["Incubator selection", "Hackathons", "Pitch events"],
      actions: ["Choose one problem", "Build a simple MVP", "Get 10 users", "Measure retention"],
      resources: [
        { name: "Startup School (YC)", note: "Free founder curriculum with office hours", url: "https://www.startupschool.org" },
        { name: "The Mom Test (book)", note: "How to actually learn from users", url: "http://momtestbook.com" },
        { name: "College incubator", note: "Grants + mentors + peers in one place" },
        { name: "Hackathons near you", note: "Prototype + network in 48 hours", url: "https://devpost.com" },
      ],
      pitfalls: [
        "Building the product before talking to users",
        "Chasing funding instead of revenue",
        "Going full-time on zero traction",
      ],
      outlook: {
        roles: ["Founder", "Product Manager", "Indie Builder"],
        salary: "Variable — uncapped",
        growth: "High risk, high reward",
      },
    },
    government: {
      path: ["Graduation completion", "Exam prep", "Mocks", "Selection process"],
      timeline: [
        { phase: "Year 1", items: ["Protect CGPA (cutoffs matter)", "Start aptitude + GK", "Decide GATE vs SSC vs UPSC"] },
        { phase: "Year 2", items: ["Target exam syllabus coverage", "Monthly mocks", "Technical optional subject"] },
        { phase: "Year 3", items: ["Weekly full mocks", "Apply to PSU/defence openings", "Interview prep"] },
        { phase: "Year 4", items: ["Attempt mains-level exams", "Balance placement as backup", "Selection process"] },
      ],
      focus: ["Aptitude", "GK", "Technical optional", "Consistency"],
      skills: {
        hard: ["Speed + accuracy", "Essay writing", "Technical depth for optional"],
        soft: ["Discipline", "Patience", "Calm under pressure"],
      },
      exams: ["GATE", "SSC JE", "UPSC ESE", "State PSC"],
      actions: ["Pick one target exam", "Make a 6-month plan", "Revise basics", "Take weekly mocks"],
      resources: [
        { name: "GATE + PSU question banks", note: "Technical strength doubles as your optional", url: "https://gate.iitk.ac.in/" },
        { name: "Previous-year papers (10 years)", note: "Pattern analysis beats blind study", url: "https://gateoverflow.in" },
        { name: "Daily current affairs", note: "Start now — GK is a marathon", url: "https://www.pib.gov.in" },
        { name: "Mock test platform", note: "Weekly mocks from Year 2 build exam temperament", url: "https://testbook.com" },
      ],
      pitfalls: [
        "Preparing for UPSC and SSC and GATE simultaneously",
        "Ignoring CGPA because 'exams don't see it' — they do",
        "Giving up after one failed attempt",
      ],
      outlook: {
        roles: ["UPSC ESE", "PSU Engineer", "SSC JE"],
        salary: "Stable + benefits",
        growth: "Lifetime security",
      },
    },
  },
};

const STORAGE_KEY = "svai:wizard-progress-v1";

interface WizardProgress {
  stage: StageId;
  goal: GoalId;
  wizardActive: boolean;
  wizardStep: number;
  checked: Record<string, string[]>;
}

function loadWizardProgress(): WizardProgress {
  const defaults: WizardProgress = {
    stage: "after10",
    goal: "software",
    wizardActive: false,
    wizardStep: 0,
    checked: {},
  };
  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<WizardProgress>;
    const stage = stages.some((s) => s.id === parsed.stage)
      ? (parsed.stage as StageId)
      : defaults.stage;
    const goal = goals.some((g) => g.id === parsed.goal)
      ? (parsed.goal as GoalId)
      : defaults.goal;
    const checked: Record<string, string[]> = {};
    if (parsed.checked && typeof parsed.checked === "object") {
      for (const [key, value] of Object.entries(parsed.checked)) {
        if (Array.isArray(value)) {
          checked[key] = value.filter((v): v is string => typeof v === "string");
        }
      }
    }
    return {
      stage,
      goal,
      wizardActive: parsed.wizardActive ?? false,
      wizardStep: typeof parsed.wizardStep === "number" ? parsed.wizardStep : 0,
      checked,
    };
  } catch {
    return defaults;
  }
}

const ROLE_INFO_CACHE_PREFIX = "svai:role-info:";
const ROLE_INFO_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function readRoleInfoCache(role: string): RoleInfo | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${ROLE_INFO_CACHE_PREFIX}${role}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: number; info?: RoleInfo };
    if (!parsed.info || typeof parsed.at !== "number") return null;
    if (Date.now() - parsed.at > ROLE_INFO_CACHE_TTL_MS) return null;
    return parsed.info;
  } catch {
    return null;
  }
}

function writeRoleInfoCache(role: string, info: RoleInfo) {
  try {
    window.localStorage.setItem(
      `${ROLE_INFO_CACHE_PREFIX}${role}`,
      JSON.stringify({ at: Date.now(), info })
    );
  } catch {
    // Ignore storage failures (private mode, quota).
  }
}

async function fetchRoleInfo(role: string, stage: string): Promise<RoleInfo> {
  const res = await fetch("/api/roles/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role, stage }),
  });
  const json = (await res.json()) as {
    ok: boolean;
    data?: { info: RoleInfo };
    error?: string;
  };
  if (!res.ok || !json.ok || !json.data?.info) {
    throw new Error(json.error ?? "Live info unavailable");
  }
  return json.data.info;
}

export function StudentLifeGuide() {
  const [stage, setStage] = useState<StageId>("after10");
  const [goal, setGoal] = useState<GoalId>("software");
  const [wizardActive, setWizardActive] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [checkedByPath, setCheckedByPath] = useState<Record<string, string[]>>({});
  const [autoFinishing, setAutoFinishing] = useState(false);
  const [confirmFullReset, setConfirmFullReset] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [liveInfo, setLiveInfo] = useState<RoleInfo | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState(false);
  const [liveRefreshing, setLiveRefreshing] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareB, setCompareB] = useState<GoalId | null>(null);
  const [liveB, setLiveB] = useState<RoleInfo | null>(null);
  const [liveBLoading, setLiveBLoading] = useState(false);
  const [liveBError, setLiveBError] = useState(false);
  const [liveBRefreshing, setLiveBRefreshing] = useState(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const searchActive = search.trim().length > 0;
  const roleBLabel =
    compareB ? goals.find((g) => g.id === compareB)?.label ?? "" : "";

  const current = useMemo(() => guide[stage][goal], [stage, goal]);
  const goalMeta = goals.find((g) => g.id === goal)!;
  const stageLabel = stages.find((s) => s.id === stage)!.label;
  const pathKey = `${stage}|${goal}`;
  const checked = useMemo(
    () => new Set(checkedByPath[pathKey] ?? []),
    [checkedByPath, pathKey]
  );

  // Filter roles by name, blurb, and the actual job titles in each path.
  const filteredGoals = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return goals;
    return goals.filter((g) => {
      const entry = guide[stage][g.id];
      return [g.label, g.blurb, ...entry.outlook.roles, entry.outlook.salary, entry.outlook.growth]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [search, stage]);

  // While searching, auto-select the first matching role so its info shows instantly.
  useEffect(() => {
    if (compareMode || !searchActive || filteredGoals.length === 0) return;
    if (!filteredGoals.some((g) => g.id === goal)) {
      const next = filteredGoals[0].id;
      setGoal(next);
      if (wizardActive) {
        setWizardStep((s) => Math.min(guide[stage][next].timeline.length - 1, s));
      }
    }
  }, [searchActive, filteredGoals, goal, stage, wizardActive, compareMode]);

  // Load a live market snapshot for the selected role while searching.
  const hasSearchMatches = filteredGoals.length > 0;
  const liveRole =
    compareMode || hasSearchMatches ? goalMeta.label : debouncedSearch;

  // Debounce the raw search term so typing never fires a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const role = liveRole;
    const wantFetch = (compareMode || searchActive) && role.length > 0;
    if (!wantFetch) {
      setLiveInfo(null);
      setLiveError(false);
      setLiveLoading(false);
      return;
    }

    // Drop any data from a previously viewed role so it's never shown under a new badge.
    setLiveInfo(null);
    setLiveError(false);
    setLiveLoading(true);

    const cached = readRoleInfoCache(role);
    if (cached) {
      setLiveInfo(cached);
      setLiveLoading(false);
      return;
    }

    let ignore = false;
    fetchRoleInfo(role, stageLabel)
      .then((info) => {
        if (ignore) return;
        setLiveInfo(info);
        setLiveError(false);
        writeRoleInfoCache(role, info);
      })
      .catch(() => {
        if (ignore) return;
        setLiveError(true);
      })
      .finally(() => {
        if (!ignore) setLiveLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [searchActive, compareMode, liveRole, stageLabel]);

  // Load live info for the second role in compare mode.
  useEffect(() => {
    if (!compareMode || !compareB) {
      setLiveB(null);
      setLiveBLoading(false);
      setLiveBError(false);
      return;
    }
    const roleB = goals.find((g) => g.id === compareB)!.label;
    setLiveB(null);
    setLiveBError(false);
    setLiveBLoading(true);

    const cached = readRoleInfoCache(roleB);
    if (cached) {
      setLiveB(cached);
      setLiveBLoading(false);
      return;
    }

    let ignore = false;
    fetchRoleInfo(roleB, stageLabel)
      .then((info) => {
        if (ignore) return;
        setLiveB(info);
        setLiveBError(false);
        writeRoleInfoCache(roleB, info);
      })
      .catch(() => {
        if (ignore) return;
        setLiveBError(true);
      })
      .finally(() => {
        if (!ignore) setLiveBLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [compareMode, compareB, stageLabel]);

  // Restore persisted progress after mount (defaults render first to avoid hydration mismatches).
  useEffect(() => {
    const saved = loadWizardProgress();
    const maxStep = guide[saved.stage][saved.goal].timeline.length - 1;
    setStage(saved.stage);
    setGoal(saved.goal);
    setWizardActive(saved.wizardActive);
    setWizardStep(Math.max(0, Math.min(maxStep, saved.wizardStep)));
    setCheckedByPath(saved.checked);
  }, []);

  // Persist progress (per-path checklist + current position) on every change.
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ stage, goal, wizardActive, wizardStep, checked: checkedByPath })
      );
    } catch {
      // Storage unavailable (private mode, quota) — progress simply won't persist.
    }
  }, [stage, goal, wizardActive, wizardStep, checkedByPath]);

  // A pending "confirm reset" belongs to the previously viewed path only.
  useEffect(() => {
    setConfirmFullReset(false);
  }, [pathKey]);

  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    },
    []
  );

  // Confetti celebration when the final phase is completed.
  useEffect(() => {
    if (!autoFinishing) return;
    let cancelled = false;
    (async () => {
      const confetti = (await import("canvas-confetti")).default;
      if (cancelled) return;
      const defaults = { zIndex: 9999 };
      confetti({
        ...defaults,
        particleCount: 110,
        spread: 100,
        startVelocity: 35,
        ticks: 70,
        origin: { x: 0.5, y: 0.6 },
      });
      confetti({
        ...defaults,
        particleCount: 55,
        angle: 60,
        spread: 60,
        startVelocity: 45,
        origin: { x: 0, y: 0.7 },
      });
      confetti({
        ...defaults,
        particleCount: 55,
        angle: 120,
        spread: 60,
        startVelocity: 45,
        origin: { x: 1, y: 0.7 },
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [autoFinishing]);

  const goToStep = (nextStep: number) => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    setWizardStep(Math.max(0, Math.min(current.timeline.length - 1, nextStep)));
  };

  const startWizard = (goalId: GoalId) => {
    setGoal(goalId);
    goToStep(0);
    setAutoFinishing(false);
    setConfirmFullReset(false);
    setWizardActive(true);
  };

  const resetPathProgress = () => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    setConfirmFullReset(false);
    setCheckedByPath((prev) => {
      const next = { ...prev };
      delete next[pathKey];
      return next;
    });
  };

  const refreshLiveInfo = async () => {
    const role = goalMeta.label;
    setLiveRefreshing(true);
    try {
      const info = await fetchRoleInfo(role, stageLabel);
      setLiveInfo(info);
      setLiveError(false);
      writeRoleInfoCache(role, info);
    } catch {
      setLiveError(true);
    } finally {
      setLiveRefreshing(false);
    }
  };

  const toggleCompare = () => {
    if (compareMode) {
      setCompareMode(false);
      setCompareB(null);
      setLiveB(null);
      setLiveBLoading(false);
      setLiveBError(false);
      setLiveBRefreshing(false);
    } else {
      const other = goals.find((g) => g.id !== goal);
      setCompareB(other?.id ?? null);
      setLiveB(null);
      setLiveBError(false);
      setCompareMode(true);
    }
  };

  const refreshLiveB = async () => {
    if (!compareB) return;
    const roleB = goals.find((g) => g.id === compareB)!.label;
    setLiveBRefreshing(true);
    try {
      const info = await fetchRoleInfo(roleB, stageLabel);
      setLiveB(info);
      setLiveBError(false);
      writeRoleInfoCache(roleB, info);
    } catch {
      setLiveBError(true);
    } finally {
      setLiveBRefreshing(false);
    }
  };

  const toggleItem = (item: string) => {
    const next = new Set(checked);
    if (next.has(item)) next.delete(item);
    else next.add(item);
    setCheckedByPath((prev) => ({ ...prev, [pathKey]: Array.from(next) }));

    // Un-ticking cancels any pending auto-advance.
    if (!next.has(item)) {
      if (advanceTimer.current) {
        clearTimeout(advanceTimer.current);
        advanceTimer.current = null;
      }
      return;
    }

    // All milestones of the current phase ticked → advance on its own.
    const phase = current.timeline[wizardStep] ?? current.timeline[0];
    if (advanceTimer.current || !phase.items.every((i) => next.has(i))) return;

    advanceTimer.current = setTimeout(() => {
      advanceTimer.current = null;
      if (wizardStep < current.timeline.length - 1) {
        setWizardStep(wizardStep + 1);
      } else {
        // Last phase done → celebrate briefly, then reveal the full roadmap.
        setAutoFinishing(true);
        advanceTimer.current = setTimeout(() => {
          advanceTimer.current = null;
          setAutoFinishing(false);
          setWizardActive(false);
        }, 1000);
      }
    }, 450);
  };

  const step = current.timeline[wizardStep] ?? current.timeline[0];
  const isLastStep = wizardStep === current.timeline.length - 1;

  return (
    <Card className="overflow-hidden border-border/60 bg-background/80 shadow-sm">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Badge variant="secondary" className="mb-2 gap-1">
              <Sparkles className="h-3 w-3" />
              Student Life Guide
            </Badge>
            <CardTitle className="text-xl">
              Choose your stage and map the next step
            </CardTitle>
          </div>
          <div className="flex flex-wrap gap-2">
            {stages.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.id}
                  type="button"
                  variant={stage === item.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setStage(item.id);
                    if (wizardActive) {
                      goToStep(0);
                      setAutoFinishing(false);
                    }
                  }}
                  className="gap-2"
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>
      </CardHeader>

      <CardContent className="grid gap-5 p-5 lg:grid-cols-[260px_1fr]">
        {/* Goal picker */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search a role…"
              className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-8 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {filteredGoals.length > 0 ? (
            filteredGoals.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => startWizard(item.id)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                  goal === item.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background hover:bg-muted/60"
                )}
              >
                <span>
                  <span className="block font-medium">{item.label}</span>
                  <span className="block text-xs text-muted-foreground">
                    {item.blurb}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            ))
          ) : (
            <div className="rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
              No saved guide for “{search.trim()}” — we&apos;ll show live market
              info instead.
              <span className="mt-1 block">
                Try “data”, “core” or “govt” for a full roadmap.
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="space-y-4">
          {wizardActive ? (
            <WizardView
              step={step}
              stepIndex={wizardStep}
              totalSteps={current.timeline.length}
              stageLabel={stageLabel}
              goalLabel={goalMeta.label}
              checked={checked}
              isLastStep={isLastStep}
              completed={autoFinishing}
              hasProgress={checked.size > 0}
              onToggle={toggleItem}
              onBack={() => goToStep(wizardStep - 1)}
              onNext={() => goToStep(wizardStep + 1)}
              onExit={() => {
                if (advanceTimer.current) {
                  clearTimeout(advanceTimer.current);
                  advanceTimer.current = null;
                }
                setWizardActive(false);
              }}
              onReset={resetPathProgress}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {searchActive && !hasSearchMatches ? (
                    <>
                      Live research for “{search.trim()}” — pick a saved role for
                      its full roadmap
                    </>
                  ) : (
                    <>
                      Full roadmap · {stageLabel} · {goalMeta.label}
                    </>
                  )}
                </p>
                <div className="flex items-center gap-1.5">
                  {checked.size > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className={cn(
                        "gap-1.5",
                        confirmFullReset && "text-destructive hover:bg-destructive/10"
                      )}
                      onClick={() =>
                        confirmFullReset ? resetPathProgress() : setConfirmFullReset(true)
                      }
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {confirmFullReset ? "Tap again to clear" : "Reset progress"}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => {
                      goToStep(0);
                      setAutoFinishing(false);
                      setWizardActive(true);
                    }}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Guided walkthrough
                  </Button>
                </div>
              </div>

              {(compareMode ||
                (searchActive &&
                  (hasSearchMatches || debouncedSearch.length > 0))) && (
                <div className="rounded-xl border border-sky-500/20 bg-gradient-to-br from-sky-500/10 to-transparent p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-500" />
                      </span>
                      <Radio className="h-4 w-4 text-sky-500" />
                      {compareMode ? "Compare roles" : "Live market snapshot"}
                    </div>
                    <button
                      type="button"
                      onClick={toggleCompare}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors",
                        compareMode
                          ? "bg-sky-500/15 text-sky-700 hover:bg-sky-500/25 dark:text-sky-300"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      )}
                    >
                      <GitCompareArrows className="h-3.5 w-3.5" />
                      {compareMode ? "Exit compare" : "Compare roles"}
                    </button>
                  </div>

                  {compareMode && (
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <select
                        value={goal}
                        onChange={(e) => {
                          const next = e.target.value as GoalId;
                          setGoal(next);
                          if (wizardActive) {
                            setWizardStep((s) =>
                              Math.min(guide[stage][next].timeline.length - 1, s)
                            );
                          }
                        }}
                        aria-label="First role to compare"
                        className="h-8 max-w-[180px] rounded-md border border-border bg-background px-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        {goals.map((g) => (
                          <option key={g.id} value={g.id} disabled={compareB === g.id}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                      <span className="text-xs font-bold text-muted-foreground">vs</span>
                      <select
                        value={compareB ?? ""}
                        onChange={(e) => setCompareB((e.target.value as GoalId) || null)}
                        aria-label="Second role to compare"
                        className="h-8 max-w-[180px] rounded-md border border-border bg-background px-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        {goals.map((g) => (
                          <option key={g.id} value={g.id} disabled={goal === g.id}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {compareMode && compareB ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      <LiveRoleCard
                        label={goalMeta.label}
                        info={liveInfo}
                        loading={liveLoading}
                        failed={liveError}
                        refreshing={liveRefreshing}
                        onRefresh={refreshLiveInfo}
                        accent="a"
                      />
                      <LiveRoleCard
                        label={roleBLabel}
                        info={liveB}
                        loading={liveBLoading}
                        failed={liveBError}
                        refreshing={liveBRefreshing}
                        onRefresh={refreshLiveB}
                        accent="b"
                      />
                    </div>
                  ) : (
                    <LiveRoleCard
                      label={hasSearchMatches ? goalMeta.label : debouncedSearch}
                      info={liveInfo}
                      loading={liveLoading}
                      failed={liveError}
                      refreshing={liveRefreshing}
                      onRefresh={refreshLiveInfo}
                      accent="a"
                    />
                  )}

                  <p className="mt-3 text-[10px] text-muted-foreground/70">
                    {compareMode
                      ? "Role A in blue · Role B in violet · researched live by StudentVault AI"
                      : "Researched live by StudentVault AI · refreshed when you search"}
                  </p>
                </div>
              )}

              {/* Career outlook strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-primary/20 bg-gradient-to-r from-primary/10 to-transparent px-4 py-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Roles
                </p>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {current.outlook.roles.map((r) => (
                    <Badge key={r} variant="secondary" className="px-1.5 py-0 text-[10px]">
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Typical salary
                </p>
                <p className="text-sm font-semibold">{current.outlook.salary}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Demand
                </p>
                <p className="text-sm font-semibold">{current.outlook.growth}</p>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="rounded-xl border border-border/60 bg-background p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <span className="rounded-md bg-primary/10 p-1.5 text-primary">
                <Route className="h-4 w-4" />
              </span>
              Phase-by-phase roadmap
            </div>
            <div className="space-y-0">
              {current.timeline.map((phase, i) => (
                <div key={phase.phase} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < current.timeline.length - 1 && (
                    <span className="absolute left-[9px] top-6 h-full w-px bg-border" />
                  )}
                  <span
                    className={cn(
                      "relative z-10 mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                      "bg-primary/10 text-primary ring-2 ring-background"
                    )}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{phase.phase}</p>
                    <ul className="mt-1 space-y-0.5">
                      {phase.items.map((item) => (
                        <li
                          key={item}
                          className="flex gap-1.5 text-sm text-muted-foreground"
                        >
                          <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Main blocks */}
          <div className="grid gap-4 md:grid-cols-2">
            <GuideBlock icon={Route} title="Pathway" items={current.path} />
            <GuideBlock icon={GraduationCap} title="Exams / Gateways" items={current.exams} />

            <GuideBlock icon={Target} title="Focus Areas" items={current.focus} />
            <GuideBlock icon={BriefcaseBusiness} title="Start This Week" items={current.actions} ordered />

            <div className="rounded-lg border border-border/60 bg-background p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <span className="rounded-md bg-primary/10 p-1.5 text-primary">
                  <Layers className="h-4 w-4" />
                </span>
                Skills to build
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Technical
                  </p>
                  <ul className="space-y-1.5">
                    {current.skills.hard.map((s) => (
                      <li key={s} className="flex gap-2 text-sm text-muted-foreground">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Soft / Habit
                  </p>
                  <ul className="space-y-1.5">
                    {current.skills.soft.map((s) => (
                      <li key={s} className="flex gap-2 text-sm text-muted-foreground">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <span className="rounded-md bg-amber-500/15 p-1.5 text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                Common pitfalls
              </div>
              <ul className="space-y-2">
                {current.pitfalls.map((p) => (
                  <li key={p} className="flex gap-2 text-sm text-muted-foreground">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Resources */}
          <div className="rounded-lg border border-border/60 bg-background p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <span className="rounded-md bg-primary/10 p-1.5 text-primary">
                <BookOpen className="h-4 w-4" />
              </span>
              Recommended resources
              <Badge variant="secondary" className="ml-auto">
                {goalMeta.label}
              </Badge>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {current.resources.map((r) => {
                const content = (
                  <>
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-medium leading-snug">
                        <span>{r.name}</span>
                        {r.url && (
                          <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground/70 transition-colors group-hover:text-primary" />
                        )}
                      </p>
                      <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
                        {r.note}
                      </p>
                    </div>
                  </>
                );
                return r.url ? (
                  <a
                    key={r.name}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex gap-2.5 rounded-md border border-border/40 bg-background/60 px-3 py-2 transition-colors hover:border-primary/40 hover:bg-background"
                  >
                    {content}
                  </a>
                ) : (
                  <div
                    key={r.name}
                    className="flex gap-2.5 rounded-md border border-border/40 bg-background/60 px-3 py-2"
                  >
                    {content}
                  </div>
                );
              })}
            </div>
          </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function WizardView({
  step,
  stepIndex,
  totalSteps,
  stageLabel,
  goalLabel,
  checked,
  isLastStep,
  completed,
  hasProgress,
  onToggle,
  onBack,
  onNext,
  onExit,
  onReset,
}: {
  step: TimelinePhase;
  stepIndex: number;
  totalSteps: number;
  stageLabel: string;
  goalLabel: string;
  checked: Set<string>;
  isLastStep: boolean;
  completed: boolean;
  hasProgress: boolean;
  onToggle: (item: string) => void;
  onBack: () => void;
  onNext: () => void;
  onExit: () => void;
  onReset: () => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setConfirmReset(false);
  }, [stepIndex]);
  const progress = ((stepIndex + 1) / totalSteps) * 100;

  return (
    <div className="space-y-4">
      {/* Progress header */}
      <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 to-transparent px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Guided walkthrough
            </p>
            <p className="truncate text-sm font-semibold">
              {goalLabel} · {stageLabel}
            </p>
          </div>
          <Badge variant="secondary" className="shrink-0">
            Step {stepIndex + 1} of {totalSteps}
          </Badge>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-primary"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
        </div>
        {hasProgress && (
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-[11px] text-muted-foreground">
              {checked.size} milestone{checked.size === 1 ? "" : "s"} saved for
              this path
            </p>
            <button
              type="button"
              onClick={() => (confirmReset ? onReset() : setConfirmReset(true))}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors",
                confirmReset
                  ? "text-destructive hover:bg-destructive/10"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              )}
            >
              <RotateCcw className="h-3 w-3" />
              {confirmReset ? "Tap again to clear" : "Reset this path"}
            </button>
          </div>
        )}
      </div>

      {/* Phase card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={stepIndex}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.18 }}
          className="rounded-xl border border-border/60 bg-background p-4"
        >
          {completed ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
              >
                <CheckCircle2 className="h-12 w-12 text-primary" />
              </motion.div>
              <p className="text-sm font-semibold">All milestones complete!</p>
              <p className="text-xs text-muted-foreground">
                Opening your full roadmap…
              </p>
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {stepIndex + 1}
                </span>
                <h3 className="text-base font-semibold">{step.phase}</h3>
              </div>
              <p className="mb-3 text-xs text-muted-foreground">
                Tick off each milestone as you complete it — your ticks stay for
                this session. Finish them all and the wizard advances on its own.
              </p>
              <ul className="space-y-2">
                {step.items.map((item) => {
                  const done = checked.has(item);
                  return (
                    <li key={item}>
                      <button
                        type="button"
                        onClick={() => onToggle(item)}
                        className={cn(
                          "flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                          done
                            ? "border-primary/30 bg-primary/5 text-muted-foreground line-through"
                            : "border-border bg-background hover:bg-muted/50"
                        )}
                      >
                        {done ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />
                        )}
                        {item}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      {!completed && (
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={stepIndex === 0}
            onClick={onBack}
            className="gap-1"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onExit}>
            See full roadmap
          </Button>
          {isLastStep ? (
            <Button type="button" size="sm" onClick={onExit} className="gap-1">
              Finish
              <CheckCircle2 className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" size="sm" onClick={onNext} className="gap-1">
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function LiveRoleCard({
  label,
  info,
  loading,
  failed,
  refreshing,
  onRefresh,
  accent = "a",
}: {
  label: string;
  info: RoleInfo | null;
  loading: boolean;
  failed: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  accent?: "a" | "b";
}) {
  const isA = accent === "a";

  return (
    <div
      className={cn(
        "flex flex-col rounded-lg border bg-background/70 p-3",
        isA ? "border-primary/20" : "border-violet-500/20"
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p
          className={cn(
            "text-sm font-semibold",
            isA ? "text-primary" : "text-violet-600 dark:text-violet-400"
          )}
        >
          {label}
        </p>
        {info && !loading && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label={`Refresh ${label}`}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground disabled:opacity-60"
          >
            <RefreshCw className={cn("h-3 w-3", refreshing && "animate-spin")} />
          </button>
        )}
      </div>

      {loading && !info ? (
        <div className="space-y-2">
          <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      ) : info ? (
        <div className="space-y-2.5">
          <p className="text-xs text-muted-foreground">{info.summary}</p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Salary
              </p>
              <p className="text-xs font-semibold">{info.salary}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Demand
              </p>
              <p className="text-xs font-semibold">{info.demand}</p>
            </div>
          </div>
          {info.skills.length > 0 && (
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                In-demand skills
              </p>
              <div className="flex flex-wrap gap-1">
                {info.skills.map((s) => (
                  <span
                    key={s}
                    className={cn(
                      "rounded-full border px-1.5 py-0.5 text-[10px]",
                      isA
                        ? "border-primary/20 bg-primary/5"
                        : "border-violet-500/20 bg-violet-500/5"
                    )}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
          {info.trends.length > 0 && (
            <ul className="space-y-1">
              {info.trends.map((t) => (
                <li key={t} className="flex gap-1.5 text-xs text-muted-foreground">
                  <span
                    className={cn(
                      "mt-1 h-1 w-1 shrink-0 rounded-full",
                      isA ? "bg-primary" : "bg-violet-500"
                    )}
                  />
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          {failed
            ? "Live data unavailable right now."
            : "Loading live market data…"}
        </p>
      )}
    </div>
  );
}

function GuideBlock({
  icon: Icon,
  title,
  items,
  ordered = false,
}: {
  icon: typeof Route;
  title: string;
  items: string[];
  ordered?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-background p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <span className="rounded-md bg-primary/10 p-1.5 text-primary">
          <Icon className="h-4 w-4" />
        </span>
        {title}
      </div>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={item} className="flex gap-2 text-sm text-muted-foreground">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-medium text-foreground">
              {ordered ? index + 1 : ""}
            </span>
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
