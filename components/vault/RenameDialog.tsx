"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DOCUMENT_NAME_MAX_LENGTH,
  DOCUMENT_NAME_MIN_LENGTH,
  preserveExtension,
} from "@/lib/vault/validation";

interface RenameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentName: string;
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (
    nextName: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

function stripExtension(name: string): string {
  if (!name.includes(".")) return name;
  return name.slice(0, name.lastIndexOf("."));
}

function validateClient(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < DOCUMENT_NAME_MIN_LENGTH) return "Name cannot be empty";
  if (trimmed.length > DOCUMENT_NAME_MAX_LENGTH)
    return `Name must be ${DOCUMENT_NAME_MAX_LENGTH} characters or fewer`;
  if (/[\/:*?"<>|\x00-\x1f]/.test(trimmed))
    return "Name contains invalid characters";
  return null;
}

export function RenameDialog({
  open,
  onOpenChange,
  currentName,
  isPending,
  errorMessage,
  onSubmit,
}: RenameDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();

  const [value, setValue] = useState<string>(() => stripExtension(currentName));
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValue(stripExtension(currentName));
      setLocalError(null);
      const t = window.setTimeout(() => inputRef.current?.focus(), 50);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [open, currentName]);

  const handleChange = useCallback(
    (next: string) => {
      setValue(next);
      if (localError) setLocalError(null);
    },
    [localError]
  );

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const trimmed = value.trim();
      const validationError = validateClient(trimmed);
      if (validationError) {
        setLocalError(validationError);
        return;
      }
      const finalName = preserveExtension({
        previousName: currentName,
        newBaseName: trimmed,
      });
      const result = await onSubmit(finalName);
      if (result.ok) onOpenChange(false);
    },
    [value, currentName, onSubmit, onOpenChange]
  );

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onOpenChange(false);
      }
    },
    [onOpenChange]
  );

  const displayError = localError ?? errorMessage;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rename document</DialogTitle>
          <DialogDescription>
            Enter a new name. The file extension is preserved automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <Label htmlFor={inputId}>Document name</Label>
            <Input
              id={inputId}
              ref={inputRef}
              value={value}
              onChange={(e) => handleChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isPending}
              maxLength={DOCUMENT_NAME_MAX_LENGTH}
              aria-invalid={displayError ? true : undefined}
              aria-describedby={displayError ? errorId : undefined}
              autoComplete="off"
              spellCheck={false}
              placeholder="Document name"
            />
            {displayError && (
              <p
                id={errorId}
                role="alert"
                className="text-xs text-destructive"
              >
                {displayError}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {value.trim().length}/{DOCUMENT_NAME_MAX_LENGTH} characters
            </p>
          </div>

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving
                </>
              ) : (
                "Save"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
