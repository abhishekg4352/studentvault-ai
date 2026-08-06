import "server-only";

import { buildDocumentOutline } from "@/lib/workspace/outline";
import { readLearningCache } from "@/lib/learning/cache";
import type { WorkspaceDocument } from "@/types/workspace";
import type { Json } from "@/lib/supabase/types";

// ============================================================================
// Mind map builder.
// Produces a tree structure combining the document outline (chapter skeleton)
// with AI key concepts and definitions from the learning hub (when available).
// The UI renders it as an interactive node graph — clicking a node opens
// explanation, notes, quiz or flashcards for that topic.
// ============================================================================

export interface MindMapNode {
  id: string;
  label: string;
  level: "root" | "chapter" | "concept" | "definition";
  children: MindMapNode[];
  actions: {
    explanation?: boolean;
    notes?: boolean;
    quiz?: boolean;
    flashcards?: boolean;
  };
}

export interface MindMap {
  root: MindMapNode;
  nodeCount: number;
  generatedAt: string;
  source: "outline" | "outline+hub";
}

function leaf(label: string, level: MindMapNode["level"]): MindMapNode {
  return { id: crypto.randomUUID(), label, level, children: [], actions: {} };
}

export async function buildMindMap(
  doc: WorkspaceDocument
): Promise<MindMap> {
  const outline = buildDocumentOutline(doc);
  let source: MindMap["source"] = "outline";

  const root: MindMapNode = {
    id: "root",
    label: doc.name.replace(/\.[^.]+$/, ""),
    level: "root",
    children: [],
    actions: { explanation: true, notes: true, quiz: true, flashcards: true },
  };

  const walk = (sections: typeof outline.sections, parent: MindMapNode, depth: number) => {
    for (const s of sections) {
      const node = leaf(s.title, depth === 0 ? "chapter" : "concept");
      node.actions = {
        explanation: true,
        notes: true,
        quiz: true,
        flashcards: true,
      };
      parent.children.push(node);
      if (s.children.length > 0) walk(s.children, node, depth + 1);
    }
  };
  walk(outline.sections, root, 0);

  // Enrich with learning-hub key concepts + definitions when cached.
  try {
    const hub = (await readLearningCache(doc.id, doc.userId, "learning_hub")) as
      | { keyConcepts?: string[]; importantDefinitions?: { term: string; definition: string }[] }
      | null;

    if (hub && (Array.isArray(hub.keyConcepts) || Array.isArray(hub.importantDefinitions))) {
      source = "outline+hub";

      const conceptNode = leaf("Key Concepts", "chapter");
      conceptNode.children = (hub.keyConcepts ?? []).slice(0, 10).map((c) => {
        const n = leaf(c, "concept");
        n.actions = { explanation: true, quiz: true, flashcards: true };
        return n;
      });
      root.children.unshift(conceptNode);

      if (Array.isArray(hub.importantDefinitions) && hub.importantDefinitions.length > 0) {
        const defNode = leaf("Important Definitions", "chapter");
        defNode.children = hub.importantDefinitions.slice(0, 8).map((d) => {
          const n = leaf(d.term, "definition");
          n.actions = { explanation: true, notes: true };
          return n;
        });
        root.children.unshift(defNode);
      }
    }
  } catch {
    // Mind map still works from outline alone.
  }

  const countNodes = (n: MindMapNode): number =>
    1 + n.children.reduce((sum, c) => sum + countNodes(c), 0);

  return {
    root,
    nodeCount: countNodes(root),
    generatedAt: new Date().toISOString(),
    source,
  };
}

/** Serialized shape for the API response (Json-safe). */
export async function buildMindMapJson(doc: WorkspaceDocument): Promise<Json> {
  const map = await buildMindMap(doc);
  return map as unknown as Json;
}
