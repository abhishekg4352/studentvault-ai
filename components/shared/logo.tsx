import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 font-semibold", className)}>
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <span className="text-sm font-bold">SV</span>
      </div>
      <span className="text-lg tracking-tight">StudentVault AI</span>
    </div>
  );
}
