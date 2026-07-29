#!/usr/bin/env node
/**
 * Updates PROJECT_STATE.json + CURRENT_TASK.md + MEMORY/changelog.md
 * after a feature is completed.
 *
 * Usage:
 *   node scripts/sync-context.js complete "Quiz Engine"
 *   node scripts/sync-context.js start "OCR"
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const STATE = path.join(ROOT, "AI_CONTEXT", "PROJECT_STATE.json");
const TASK = path.join(ROOT, "CURRENT_TASK.md");
const CHANGELOG = path.join(ROOT, "MEMORY", "changelog.md");

const [, , cmd, name] = process.argv;
if (!cmd || !name) {
  console.error("Usage: sync-context.js <complete|start> \"<feature name>\"");
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);

if (cmd === "complete") {
  const state = JSON.parse(fs.readFileSync(STATE, "utf8"));

  // Move from planned → partial or completed
  const wasPartial = state.partial.includes(name);
  state.partial = state.partial.filter((f) => f !== name);
  if (!wasPartial) {
    if (!state.completed.includes(name)) state.completed.push(name);
  }
  delete state.planned[name];
  state.current.feature = name;
  state.current.status = "completed";
  state.current.lastUpdate = today;

  fs.writeFileSync(STATE, JSON.stringify(state, null, 2));

  const changelog = fs.readFileSync(CHANGELOG, "utf8");
  const entry = `\n### v${state.current.version} (${today})\n\n- Completed: ${name}\n`;
  fs.writeFileSync(CHANGELOG, changelog + entry);

  console.log(`✓ Marked "${name}" complete in PROJECT_STATE.json + changelog.md`);
}

if (cmd === "start") {
  const state = JSON.parse(fs.readFileSync(STATE, "utf8"));
  state.current.feature = name;
  state.current.status = "in-progress";
  state.current.lastUpdate = today;
  fs.writeFileSync(STATE, JSON.stringify(state, null, 2));

  const task = `# Current Task\n\n## Feature\n${name}\n\n## Status\nIn Progress\n\n## Version\nv${state.current.version}\n\n## Last Update\n${today}\n`;
  fs.writeFileSync(TASK, task);
  console.log(`✓ Started "${name}"`);
}
