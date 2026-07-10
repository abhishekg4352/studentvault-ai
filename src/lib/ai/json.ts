import "server-only";

function stripFences(raw: string): string[] {
  const matches = [...raw.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)];
  return matches.length > 0 ? matches.map((m) => m[1]) : [raw];
}

function findBalancedJsonObject(input: string): string | null {
  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === "\"") {
        inString = false;
      }
      continue;
    }

    if (ch === "\"") {
      inString = true;
      continue;
    }

    if (ch === "{") {
      if (depth === 0) start = i;
      depth += 1;
      continue;
    }

    if (ch === "}" && depth > 0) {
      depth -= 1;
      if (depth === 0 && start !== -1) {
        return input.slice(start, i + 1);
      }
    }
  }

  return null;
}

export function parseJsonObjectFromModel(raw: string): Record<string, unknown> {
  for (const candidate of stripFences(raw)) {
    const jsonText = findBalancedJsonObject(candidate.trim());
    if (!jsonText) continue;

    try {
      const parsed = JSON.parse(jsonText);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Keep scanning other fenced/unfenced candidates.
    }
  }

  throw new Error("Failed to parse model JSON output");
}
