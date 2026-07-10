"use client";

import { useRouter } from "next/navigation";
import { Bot } from "lucide-react";

import { Button } from "@/components/ui/button";

interface OpenWorkspaceButtonProps {
  documentId: string;
  className?: string;
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
}

export function OpenWorkspaceButton({
  documentId,
  className,
  variant = "ghost",
  size = "sm",
}: OpenWorkspaceButtonProps) {
  const router = useRouter();

  const handleClick = () => {
    router.push(`/workspace/${documentId}`);
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleClick}
      className={className}
      aria-label="Open Workspace"
      title="Open Workspace"
    >
      <Bot className="h-4 w-4" />
      <span className="ml-1 hidden sm:inline">Open Workspace</span>
    </Button>
  );
}
