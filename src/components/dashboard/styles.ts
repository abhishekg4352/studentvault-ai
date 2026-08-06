import type { MetricColor, WidgetSpan } from "@/lib/dashboard/types";

// ============================================================================
// Shared visual tokens for the dashboard widgets — literal Tailwind classes so
// the JIT compiler keeps them. One source of truth for accent colors and the
// responsive widget spans driven by the database template.
// ============================================================================

export interface MetricStyle {
  gradient: string; // icon container gradient
  text: string; // accent text color
  softBg: string; // soft tinted background
  bar: string; // progress bar gradient
  glow: string; // hover glow shadow color
  ring: string; // hover ring color
}

export const METRIC_STYLES: Record<MetricColor, MetricStyle> = {
  blue: {
    gradient: "from-sky-500 to-blue-600",
    text: "text-sky-600 dark:text-sky-400",
    softBg: "bg-sky-500/10",
    bar: "from-sky-500 to-blue-600",
    glow: "group-hover:shadow-sky-500/25",
    ring: "group-hover:ring-sky-500/25",
  },
  violet: {
    gradient: "from-violet-500 to-purple-600",
    text: "text-violet-600 dark:text-violet-400",
    softBg: "bg-violet-500/10",
    bar: "from-violet-500 to-purple-600",
    glow: "group-hover:shadow-violet-500/25",
    ring: "group-hover:ring-violet-500/25",
  },
  emerald: {
    gradient: "from-emerald-500 to-teal-600",
    text: "text-emerald-600 dark:text-emerald-400",
    softBg: "bg-emerald-500/10",
    bar: "from-emerald-500 to-teal-600",
    glow: "group-hover:shadow-emerald-500/25",
    ring: "group-hover:ring-emerald-500/25",
  },
  amber: {
    gradient: "from-amber-500 to-orange-600",
    text: "text-amber-600 dark:text-amber-400",
    softBg: "bg-amber-500/10",
    bar: "from-amber-500 to-orange-600",
    glow: "group-hover:shadow-amber-500/25",
    ring: "group-hover:ring-amber-500/25",
  },
  rose: {
    gradient: "from-rose-500 to-pink-600",
    text: "text-rose-600 dark:text-rose-400",
    softBg: "bg-rose-500/10",
    bar: "from-rose-500 to-pink-600",
    glow: "group-hover:shadow-rose-500/25",
    ring: "group-hover:ring-rose-500/25",
  },
  sky: {
    gradient: "from-sky-400 to-cyan-500",
    text: "text-sky-600 dark:text-sky-400",
    softBg: "bg-sky-500/10",
    bar: "from-sky-400 to-cyan-500",
    glow: "group-hover:shadow-sky-500/25",
    ring: "group-hover:ring-sky-500/25",
  },
  orange: {
    gradient: "from-orange-500 to-amber-500",
    text: "text-orange-600 dark:text-orange-400",
    softBg: "bg-orange-500/10",
    bar: "from-orange-500 to-amber-500",
    glow: "group-hover:shadow-orange-500/25",
    ring: "group-hover:ring-orange-500/25",
  },
  teal: {
    gradient: "from-teal-500 to-emerald-500",
    text: "text-teal-600 dark:text-teal-400",
    softBg: "bg-teal-500/10",
    bar: "from-teal-500 to-emerald-500",
    glow: "group-hover:shadow-teal-500/25",
    ring: "group-hover:ring-teal-500/25",
  },
  fuchsia: {
    gradient: "from-fuchsia-500 to-purple-600",
    text: "text-fuchsia-600 dark:text-fuchsia-400",
    softBg: "bg-fuchsia-500/10",
    bar: "from-fuchsia-500 to-purple-600",
    glow: "group-hover:shadow-fuchsia-500/25",
    ring: "group-hover:ring-fuchsia-500/25",
  },
};

/** Responsive grid placement per widget span (used inside a lg:grid-cols-6 row). */
export const SPAN_CLASSES: Record<WidgetSpan, string> = {
  full: "lg:col-span-6",
  half: "lg:col-span-3",
  third: "lg:col-span-2",
  "two-thirds": "lg:col-span-4",
};

export const DEFAULT_SPAN_CLASS = SPAN_CLASSES.full;
