import { GpaCalculator } from "@/components/tools/gpa-calculator";

export default function GpaPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">GPA Calculator</h1>
        <p className="mt-2 text-muted-foreground">
          Calculate your semester and cumulative GPA with multiple grading scales
        </p>
      </div>
      <GpaCalculator />
    </div>
  );
}
