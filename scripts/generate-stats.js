#!/usr/bin/env node
/**
 * Generates AI_CONTEXT/PROJECT_STATS.json by counting features in src/.
 *
 * Usage: node scripts/generate-stats.js
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src");
const STATE = path.join(ROOT, "AI_CONTEXT", "PROJECT_STATE.json");
const OUT = path.join(ROOT, "AI_CONTEXT", "PROJECT_STATS.json");

const walk = (dir) => {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
};

const files = walk(SRC);

const count = (re) => files.reduce((n, f) => n + (re.test(fs.readFileSync(f, "utf8")) ? 1 : 0), 0);

const components = count(/export\s+(?:default\s+)?(?:function|const)\s+[A-Z]\w*/);
const hooks = count(/export\s+(?:default\s+)?function\s+use[A-Z]/);
const apiRoutes = files.filter((f) => f.includes("/api/") && f.endsWith("route.ts")).length;
const contexts = count(/createContext\s*\(/);
const providers = count(/^export\s+(?:default\s+)?function\s+\w+Provider/m);

const state = JSON.parse(fs.readFileSync(STATE, "utf8"));

const stats = {
  components,
  hooks,
  apiRoutes,
  databaseTables: state.inferred.databaseTables.length,
  providers,
  contexts,
  aiModules: state.completed.filter((f) => /Tutor|Summary|Notes|Questions|Flashcards|Chat|Learning Hub/i.test(f)).length,
  workspaceTabs: 7,
  featureFlags: Object.keys(state.verified).length + 9, // verified flags + planned
  generatedAt: new Date().toISOString(),
  files: {
    tsx: files.filter((f) => f.endsWith(".tsx")).length,
    ts: files.filter((f) => f.endsWith(".ts")).length,
  },
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(stats, null, 2));
console.log(`✓ Wrote ${OUT}`);
