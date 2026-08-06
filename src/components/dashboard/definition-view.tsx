"use client";

import { WidgetRenderer } from "@/components/dashboard/widget-registry";
import { SPAN_CLASSES, DEFAULT_SPAN_CLASS } from "@/components/dashboard/styles";
import type { DashboardDefinition } from "@/lib/dashboard/types";

interface DashboardDefinitionViewProps {
  definition: DashboardDefinition;
}

/**
 * The dashboard renderer. It never decides *what* to show — the widget order
 * and spans come from the database template (with per-user overrides in
 * dashboard_settings). Widgets are resolved through the registry, so a new
 * education level is just a new template row in the DB.
 */
export function DashboardDefinitionView({ definition }: DashboardDefinitionViewProps) {
  return (
    <div className="relative space-y-6">
      {/* ambient background glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-primary/[0.06] via-violet-500/[0.04] to-transparent" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-6 lg:gap-6">
        {definition.widgets.map((slot, index) => (
          <div key={slot.id} className={SPAN_CLASSES[slot.span] ?? DEFAULT_SPAN_CLASS}>
            <WidgetRenderer
              id={slot.id}
              sections={definition.sections}
              definition={definition}
              index={index}
            />
          </div>
        ))}
      </div>

      <footer className="flex items-center justify-between border-t border-border/50 pb-2 pt-6 text-xs text-muted-foreground/70">
        <p>
          Dashboard rendered by your{" "}
          <span className="font-medium text-foreground/80">
            {definition.educationLevel ?? "student"}
          </span>{" "}
          profile · widgets loaded from the database
        </p>
        <p className="tabular-nums">
          Updated {new Date(definition.generatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
        </p>
      </footer>
    </div>
  );
}
