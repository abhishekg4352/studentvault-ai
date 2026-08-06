"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BarChart3,
  BookOpen,
  Briefcase,
  Calculator,
  Check,
  CheckCircle2,
  Code2,
  Cog,
  Cpu,
  Database,
  Dna,
  FileText,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  Landmark,
  Lightbulb,
  Palette,
  Rocket,
  School,
  Sparkles,
  Target,
  TrendingUp,
  University,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  BOARDS,
  BRANCHES_BY_DEGREE,
  CLASSES,
  COMPETITIVE_EXAMS,
  DEGREES,
  DEFAULT_BRANCHES,
  DIPLOMA_STREAMS,
  EDUCATION_LEVELS,
  LANGUAGES,
  MEDIUMS,
  PLACEMENT_DOMAINS,
  SEMESTERS,
  STREAM_COMBINATIONS,
  STREAMS,
  type EducationLevel,
} from "@/lib/profile/profile";
import { saveStudentProfile } from "@/lib/profile/actions";
import type { StudentProfile } from "@/lib/supabase/types";

const LEVEL_ICONS: Record<EducationLevel, LucideIcon> = {
  school: School,
  diploma: BookOpen,
  college: University,
  competitive: Target,
  placement: Rocket,
  professional: Briefcase,
};

const STREAM_ICONS: Record<string, LucideIcon> = {
  Science: Atom,
  Commerce: Calculator,
  Arts: Palette,
};

const COMBO_ICONS: Record<string, LucideIcon> = {
  PCM: Atom,
  PCB: FlaskConical,
  PCMB: Dna,
};

const EXAM_ICONS: Record<string, LucideIcon> = {
  JEE: Atom,
  NEET: HeartPulse,
  GATE: Cpu,
  CAT: TrendingUp,
  UPSC: Landmark,
  SSC: FileText,
  Banking: Landmark,
  "State PSC": Landmark,
  Others: Target,
};

const DOMAIN_ICONS: Record<string, LucideIcon> = {
  Software: Code2,
  "Core Engineering": Cog,
  "Data Science": Database,
  Consulting: BarChart3,
  "Product Management": Lightbulb,
  Others: Sparkles,
};

interface WizardForm {
  education_level: string;
  class: string;
  board: string;
  medium: string;
  stream: string;
  stream_combination: string;
  degree: string;
  university: string;
  branch: string;
  semester: string;
  competitive_exam: string;
  placement_domain: string;
  preferred_language: string;
  career_goal: string;
}

function emptyForm(): WizardForm {
  return {
    education_level: "",
    class: "",
    board: "",
    medium: "",
    stream: "",
    stream_combination: "",
    degree: "",
    university: "",
    branch: "",
    semester: "",
    competitive_exam: "",
    placement_domain: "",
    preferred_language: "English",
    career_goal: "",
  };
}

function fromProfile(p: StudentProfile | null): WizardForm {
  if (!p) return emptyForm();
  return {
    education_level: p.education_level ?? "",
    class: p.class ?? "",
    board: p.board ?? "",
    medium: p.medium ?? "",
    stream: p.stream ?? "",
    stream_combination: p.stream_combination ?? "",
    degree: p.degree ?? "",
    university: p.university ?? "",
    branch: p.branch ?? "",
    semester: p.semester ?? "",
    competitive_exam: p.competitive_exam ?? "",
    placement_domain: p.placement_domain ?? "",
    preferred_language: p.preferred_language ?? "English",
    career_goal: p.career_goal ?? "",
  };
}

interface Option {
  value: string;
  label?: string;
  description?: string;
  icon?: LucideIcon;
}

function OptionCards({
  options,
  selected,
  onSelect,
  columns = 2,
}: {
  options: Option[];
  selected: string;
  onSelect: (value: string) => void;
  columns?: number;
}) {
  return (
    <div className={cn("grid gap-3", columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = selected === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSelect(opt.value)}
            className={cn(
              "group relative flex items-start gap-3 rounded-2xl border bg-background p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
              active
                ? "border-primary/60 bg-primary/5 shadow-sm ring-2 ring-primary/20"
                : "border-border hover:border-primary/40"
            )}
          >
            {Icon && (
              <div
                className={cn(
                  "rounded-xl p-2.5 transition-colors duration-200",
                  active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground group-hover:text-primary"
                )}
              >
                <Icon className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className={cn("text-sm font-semibold", active && "text-primary")}>
                {opt.label ?? opt.value}
              </p>
              {opt.description && (
                <p className="mt-0.5 text-xs text-muted-foreground">{opt.description}</p>
              )}
            </div>
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-200",
                active ? "border-primary bg-primary text-primary-foreground" : "border-border"
              )}
            >
              {active && <Check className="h-3 w-3" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ChipGrid({
  options,
  selected,
  onSelect,
}: {
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = selected === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onSelect(opt)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200",
              active
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-background text-foreground/80 hover:border-primary/50 hover:text-primary"
            )}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export function OnboardingWizard({
  existingProfile,
  mode,
}: {
  existingProfile: StudentProfile | null;
  mode: "onboarding" | "settings";
}) {
  const [form, setForm] = useState<WizardForm>(() => fromProfile(existingProfile));
  const [stepIndex, setStepIndex] = useState(() =>
    mode === "settings" && existingProfile?.education_level ? 1 : 0
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const set = useCallback((patch: Partial<WizardForm>) => setForm((f) => ({ ...f, ...patch })), []);

  const resetLevelFields = useCallback(
    (level: string) => {
      // Editing mode: warn before wiping a completed profile on stage change.
      if (
        mode === "settings" &&
        existingProfile?.education_level &&
        existingProfile.education_level !== level &&
        !window.confirm(
          "Changing your stage clears the current answers. Do you want to continue?"
        )
      ) {
        return;
      }
      setForm((f) => ({
        ...f,
        education_level: level,
        class: "",
        board: "",
        medium: "",
        stream: "",
        stream_combination: "",
        degree: "",
        university: "",
        branch: "",
        semester: "",
        competitive_exam: "",
        placement_domain: "",
        career_goal: "",
      }));
    },
    [mode, existingProfile]
  );

  const steps = useMemo(() => {
    const branchOptions =
      BRANCHES_BY_DEGREE[form.degree] ?? (form.degree === "Others" ? [] : DEFAULT_BRANCHES);

    const list: {
      id: string;
      title: string;
      subtitle: string;
      ready: boolean;
      body: React.ReactNode;
    }[] = [];

    list.push({
      id: "level",
      title: "Who are you?",
      subtitle: "Pick the stage of your education journey",
      ready: Boolean(form.education_level),
      body: (
        <OptionCards
          columns={2}
          options={EDUCATION_LEVELS.map((l) => ({
            value: l.value,
            label: l.label,
            description: l.description,
            icon: LEVEL_ICONS[l.value],
          }))}
          selected={form.education_level}
          onSelect={resetLevelFields}
        />
      ),
    });

    switch (form.education_level) {
      case "school":
        list.push({
          id: "class",
          title: "Which class are you in?",
          subtitle: "We'll tailor subjects and resources to your grade",
          ready: Boolean(form.class),
          body: (
            <ChipGrid options={CLASSES} selected={form.class} onSelect={(v) => set({ class: v })} />
          ),
        });
        list.push({
          id: "board",
          title: "Which board are you under?",
          subtitle: "So we can match your syllabus and exam patterns",
          ready: Boolean(form.board),
          body: (
            <ChipGrid options={BOARDS} selected={form.board} onSelect={(v) => set({ board: v })} />
          ),
        });
        list.push({
          id: "medium",
          title: "Medium of instruction",
          subtitle: "Your preferred study language",
          ready: Boolean(form.medium),
          body: (
            <ChipGrid
              options={MEDIUMS}
              selected={form.medium}
              onSelect={(v) => set({ medium: v })}
            />
          ),
        });
        list.push({
          id: "stream",
          title: "Choose your stream",
          subtitle: "For Classes 11–12 (or your future plan)",
          ready: Boolean(form.stream),
          body: (
            <OptionCards
              columns={3}
              options={STREAMS.map((s) => ({
                value: s,
                icon: STREAM_ICONS[s],
                description:
                  s === "Science" ? "PCM / PCB / PCMB" : s === "Commerce" ? "Accounts, business, economics" : "Humanities & social sciences",
              }))}
              selected={form.stream}
              onSelect={(v) => set({ stream: v, stream_combination: "" })}
            />
          ),
        });
        if (form.stream === "Science") {
          list.push({
            id: "combo",
            title: "Which science combination?",
            subtitle: "This shapes your Class 11–12 subject set",
            ready: Boolean(form.stream_combination),
            body: (
              <OptionCards
                columns={3}
                options={STREAM_COMBINATIONS.map((c) => ({
                  value: c,
                  icon: COMBO_ICONS[c],
                  description:
                    c === "PCM"
                      ? "Physics, Chemistry, Maths"
                      : c === "PCB"
                        ? "Physics, Chemistry, Biology"
                        : "Physics, Chemistry, Maths + Bio",
                }))}
                selected={form.stream_combination}
                onSelect={(v) => set({ stream_combination: v })}
              />
            ),
          });
        }
        break;

      case "diploma":
        list.push({
          id: "stream",
          title: "Which diploma stream?",
          subtitle: "Pick the branch of your polytechnic program",
          ready: Boolean(form.branch),
          body: (
            <OptionCards
              columns={2}
              options={DIPLOMA_STREAMS.map((s) => ({
                value: s,
                icon: Cog,
                description: s === "Computer Science / IT" ? "Programming, networking, web" : "Hands-on technical training",
              }))}
              selected={form.branch}
              onSelect={(v) => set({ branch: v })}
            />
          ),
        });
        break;

      case "college":
        list.push({
          id: "degree",
          title: "What degree are you pursuing?",
          subtitle: "BTech, BCA, MBA, MBBS and more",
          ready: Boolean(form.degree),
          body: (
            <div className="flex flex-wrap gap-2">
              {DEGREES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => set({ degree: d, branch: "", university: "" })}
                  className={cn(
                    "rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all duration-200",
                    form.degree === d
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-background hover:border-primary/50 hover:text-primary"
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          ),
        });
        list.push({
          id: "college-details",
          title: "University, branch & semester",
          subtitle: "So your dashboard shows the right subjects",
          ready: Boolean(form.semester),
          body: (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="wiz-university">University / College</Label>
                <Input
                  id="wiz-university"
                  placeholder="e.g. Amrita Vishwa Vidyapeetham"
                  value={form.university}
                  onChange={(e) => set({ university: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Branch</Label>
                {branchOptions.length > 0 ? (
                  <ChipGrid options={branchOptions} selected={form.branch} onSelect={(v) => set({ branch: v })} />
                ) : (
                  <Input
                    placeholder="e.g. Computer Science"
                    value={form.branch}
                    onChange={(e) => set({ branch: e.target.value })}
                  />
                )}
              </div>
              <div className="space-y-2">
                <Label>Current semester</Label>
                <ChipGrid options={SEMESTERS} selected={form.semester} onSelect={(v) => set({ semester: v })} />
              </div>
            </div>
          ),
        });
        break;

      case "competitive":
        list.push({
          id: "exam",
          title: "Which exam are you preparing for?",
          subtitle: "We'll load the right prep modules",
          ready: Boolean(form.competitive_exam),
          body: (
            <OptionCards
              columns={2}
              options={COMPETITIVE_EXAMS.map((e) => ({
                value: e,
                icon: EXAM_ICONS[e] ?? Target,
                description: "Focused prep modules, PYQs & mocks",
              }))}
              selected={form.competitive_exam}
              onSelect={(v) => set({ competitive_exam: v })}
            />
          ),
        });
        break;

      case "placement":
        list.push({
          id: "domain",
          title: "Preferred placement domain",
          subtitle: "Which roles are you targeting?",
          ready: Boolean(form.placement_domain),
          body: (
            <OptionCards
              columns={2}
              options={PLACEMENT_DOMAINS.map((d) => ({
                value: d,
                icon: DOMAIN_ICONS[d] ?? Rocket,
                description: "Interview prep built around this domain",
              }))}
              selected={form.placement_domain}
              onSelect={(v) => set({ placement_domain: v })}
            />
          ),
        });
        break;

      case "professional":
        // No extra step — straight to the final step.
        break;
    }

    list.push({
      id: "goal",
      title:
        form.education_level === "professional"
          ? "Tell us about your work"
          : "Set a goal (optional)",
      subtitle:
        form.education_level === "professional"
          ? "We'll tailor your dashboard to your role"
          : "Helps us personalize recommendations",
      ready: true,
      body: (
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="wiz-goal">
              {form.education_level === "professional"
                ? "Current role / field"
                : form.education_level === "competitive"
                  ? "Target college / rank / stream"
                  : form.education_level === "placement"
                    ? "Dream role / company"
                    : "Career goal"}
            </Label>
            <Textarea
              id="wiz-goal"
              placeholder={
                form.education_level === "school"
                  ? "e.g. Become a software engineer"
                  : form.education_level === "competitive"
                    ? "e.g. Top 1000 in JEE Advanced"
                    : form.education_level === "placement"
                      ? "e.g. SDE at a top product company"
                      : form.education_level === "professional"
                        ? "e.g. Senior full-stack engineer"
                        : "e.g. Crack GATE and join a PSU"
              }
              value={form.career_goal}
              onChange={(e) => set({ career_goal: e.target.value })}
              className="min-h-[90px] resize-none"
            />
          </div>
          <div className="space-y-2">
            <Label>Preferred study language</Label>
            <ChipGrid
              options={LANGUAGES}
              selected={form.preferred_language}
              onSelect={(v) => set({ preferred_language: v })}
            />
          </div>
        </div>
      ),
    });

    return list;
  }, [form, set, resetLevelFields]);

  const total = steps.length;
  const isLast = stepIndex === total - 1;
  const step = steps[stepIndex];
  const progress = ((stepIndex + 1) / total) * 100;

  const canContinue = step?.ready ?? false;

  async function handleFinish() {
    setSaving(true);
    setSaveError(null);
    const res = await saveStudentProfile(form, {
      onboarding: mode === "onboarding",
      ...(mode === "onboarding" ? { redirectTo: "/dashboard" } : {}),
    });
    if (res.error) {
      setSaveError(res.error);
      setSaving(false);
      return;
    }
    if (mode === "settings") {
      setSaved(true);
      setSaving(false);
    }
  }

  function handleNext() {
    if (!canContinue) return;
    if (isLast) {
      handleFinish();
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  // ------------------------------------------------------------------ render

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-background/80 shadow-xl backdrop-blur-xl">
      {/* decorative gradient blobs */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative p-6 sm:p-10">
        {/* progress */}
        <div className="mb-8">
          <div className="mb-3 flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>
              {mode === "settings" ? "Edit your profile" : "Set up your profile"} · Step {stepIndex + 1} of {total}
            </span>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-primary">
              {Math.round(progress)}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-primary to-violet-500"
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            />
          </div>
        </div>

        {saved ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-4 py-10 text-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10 text-green-500">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Profile saved!</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Your dashboard is now personalized to your journey.
              </p>
            </div>
            <Button asChild>
              <a href="/dashboard">
                Go to dashboard <ArrowRight className="ml-1.5 h-4 w-4" />
              </a>
            </Button>
          </motion.div>
        ) : (
          <>
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: 32 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -32 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                <div className="mb-6">
                  <h1 className="text-2xl font-bold tracking-tight">{step.title}</h1>
                  {step.subtitle && (
                    <p className="mt-1 text-sm text-muted-foreground">{step.subtitle}</p>
                  )}
                </div>
                {step.body}
              </motion.div>
            </AnimatePresence>

            {saveError && (
              <p className="mt-4 rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                {saveError}
              </p>
            )}

            <div className="mt-8 flex items-center justify-between border-t border-border/60 pt-5">
              <div>
                {stepIndex > 0 ? (
                  <Button
                    variant="ghost"
                    onClick={() => setStepIndex((i) => i - 1)}
                    disabled={saving}
                  >
                    <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
                  </Button>
                ) : mode === "settings" ? (
                  <Button variant="ghost" asChild>
                    <a href="/dashboard">Cancel</a>
                  </Button>
                ) : (
                  <span className="hidden text-xs text-muted-foreground sm:block">
                    <GraduationCap className="mr-1 inline h-3.5 w-3.5" />
                    One profile that grows with you
                  </span>
                )}
              </div>

              <Button
                size="lg"
                disabled={!canContinue || saving}
                onClick={handleNext}
                className="min-w-[150px] rounded-xl"
              >
                {saving ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background/30 border-t-background" />
                    Saving…
                  </>
                ) : isLast ? (
                  mode === "settings" ? (
                    "Save changes"
                  ) : (
                    "Finish setup"
                  )
                ) : (
                  <>
                    Continue <ArrowRight className="ml-1.5 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
