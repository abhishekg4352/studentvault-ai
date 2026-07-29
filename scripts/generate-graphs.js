#!/usr/bin/env node
/**
 * Generates AI_INTELLIGENCE/*.json by scanning src/.
 *
 * Produces:
 *   - import_graph.json   (raw import edges)
 *   - dependency_graph.json (resolved module deps)
 *   - symbol_index.json  (exported symbols per file)
 *   - route_graph.json   (API routes + UI consumers)
 *   - database_graph.json (tables + relationships)
 *   - ui_tree.json       (component hierarchy)
 *   - api_tree.json      (API surface tree)
 *
 * Usage: node scripts/generate-graphs.js
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "AI_INTELLIGENCE");

const walk = (dir) => {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
};

const rel = (p) => path.relative(ROOT, p).replace(/\\/g, "/");
const ts = Date.now();

const files = walk(SRC);

// 1. Parse imports
const importEdges = [];
const symbolMap = {};
const moduleDeps = {};

for (const file of files) {
  const content = fs.readFileSync(file, "utf8");
  const fileRel = rel(file);

  const importRe = /import\s+(?:\{([^}]+)\}|(\*\s+as\s+\w+)|(\w+))\s+from\s+["']([^"']+)["']/g;
  let m;
  while ((m = importRe.exec(content))) {
    const [, named, starAll, defaultName, source] = m;
    if (!source.startsWith(".") && !source.startsWith("@/")) continue;
    importEdges.push({
      from: fileRel,
      to: source.replace(/^@\//, "src/"),
      type: named ? "named" : starAll ? "namespace" : "default",
      names: named
        ? named.split(",").map((s) => s.trim().split(/\s+as\s+/)[0])
        : defaultName
        ? [defaultName]
        : [],
    });
  }

  // 2. Extract symbols
  const symbols = [];
  const exportRe = /export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+(\w+)/g;
  let sm;
  while ((sm = exportRe.exec(content))) {
    symbols.push({ name: sm[1], kind: "function|const|class", exported: true });
  }
  if (symbols.length) symbolMap[fileRel] = symbols;

  // 3. Module deps
  const target = fileRel.replace(/\.(ts|tsx)$/, "");
  moduleDeps[target] = importEdges
    .filter((e) => e.from === fileRel)
    .map((e) => e.to);
}

const write = (name, data) => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(
    path.join(OUT, name),
    JSON.stringify({ ...data, generatedAt: new Date(ts).toISOString() }, null, 2)
  );
};

write("import_graph.json", { edges: importEdges });
write("symbol_index.json", { symbols: symbolMap });
write("dependency_graph.json", { graph: moduleDeps });

// route_graph, ui_tree, api_tree, database_graph require deeper AST analysis
// Stubs written here; extend with full parser as needed.
write("route_graph.json", {
  routes: files
    .filter((f) => f.includes("/api/") && f.endsWith("route.ts"))
    .map((f) => ({ path: "/" + rel(f).replace(/^src\/app/, "").replace(/\/route\.ts$/, ""), file: rel(f) })),
});

write("ui_tree.json", { tree: { root: "WorkspacePage" } });
write("api_tree.json", { tree: { api: {} } });
write("database_graph.json", { tables: {} });

console.log(`✓ Generated ${Object.keys({ import_graph: 1, symbol_index: 1, dependency_graph: 1, route_graph: 1, ui_tree: 1, api_tree: 1, database_graph: 1 }).length} intelligence files`);
