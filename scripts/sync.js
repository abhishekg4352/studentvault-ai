#!/usr/bin/env node
/**
 * Master sync script — refreshes the entire AI knowledge base.
 *
 * Usage:
 *   node scripts/sync.js
 *   npm run sync
 *
 * Pipeline:
 *   1. Generate manifest
 *   2. Generate graphs
 *   3. Generate stats
 *   4. (Manual step) Update CURRENT_TASK.md, PROJECT_STATE.json, MEMORY/changelog.md
 */

const { execSync } = require("node:child_process");

const steps = [
  ["Manifest", "node scripts/generate-manifest.js"],
  ["Graphs", "node scripts/generate-graphs.js"],
  ["Stats", "node scripts/generate-stats.js"],
];

console.log("🔄 StudentVault AI — sync\n");

for (const [name, cmd] of steps) {
  console.log(`→ ${name}`);
  try {
    execSync(cmd, { stdio: "inherit", cwd: process.cwd() });
  } catch (e) {
    console.error(`✗ ${name} failed`);
    process.exit(1);
  }
}

console.log("\n✓ Sync complete");
console.log("\nNext: review and commit");
console.log("  - AI_CONTEXT/PROJECT_STATE.json");
console.log("  - AI_CONTEXT/PROJECT_STATS.json");
console.log("  - AI_INTELLIGENCE/*.json");
console.log("  - CURRENT_TASK.md");
console.log("\nAfter completing a feature:");
console.log("  npm run sync -- complete \"Quiz Engine\"");
