"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
  icon?: React.ComponentType<{ className?: string }>;
}

export function ErrorState({
  message = "Something went wrong",
  onRetry,
  icon: Icon = AlertTriangle,
}: ErrorStateProps) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 py-16 text-center">
      <div className="rounded-full bg-destructive/10 p-3 text-destructive">
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm text-destructive">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Retry
        </Button>
      )}
    </div>
  );
}
