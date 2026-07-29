
---

## 📄 `scripts/generate-manifest.js`

```js
#!/usr/bin/env node
/**
 * Generates AI_CONTEXT/CODEBASE_MANIFEST.json by scanning src/.
 *
 * Usage: node scripts/generate-manifest.js
 *
 * Scans for:
 *   - React components (*.tsx files exporting PascalCase names)
 *   - Hooks (use* functions in hooks/ and components/**\/hooks/)
 *   - API routes (app/api/**\/route.ts)
 *
 * Extracts imports via regex. Not a full AST parser, but accurate enough.
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "AI_CONTEXT", "CODEBASE_MANIFEST.json");

const walk = (dir) => {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
};

const isComponent = (file, content) => {
  if (!file.endsWith(".tsx")) return false;
  return /export\s+(default\s+)?(function|const)\s+[A-Z]\w*/.test(content);
};

const isHook = (file, content) =>
  /export\s+(default\s+)?function\s+use[A-Z]\w*/.test(content);

const isRoute = (file) => file.endsWith("route.ts") && file.includes("/api/");

const extractImports = (content) => {
  const imports = new Set();
  const re = /import\s+(?:\{[^}]+\}|[\w*]+)\s+from\s+["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(content))) {
    if (m[1].startsWith(".") || m[1].startsWith("@/")) {
      imports.add(m[1].replace("@/", "src/"));
    }
  }
  return [...imports];
};

const files = walk(SRC);
const components = [];
const hooks = [];
const apiRoutes = [];

for (const file of files) {
  const content = fs.readFileSync(file, "utf8");
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");

  if (isRoute(file)) {
    const method = (content.match(/export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE)/) || [])[1] ?? "POST";
    apiRoutes.push({ path: rel, method, auth: /getUser|auth\.userId/.test(content) });
    continue;
  }

  if (isComponent(file, content)) {
    const name = (content.match(/export\s+(?:default\s+)?(?:function|const)\s+([A-Z]\w*)/) || [])[1];
    if (name) components.push({ name, path: rel, type: "client", imports: extractImports(content) });
    continue;
  }

  if (isHook(file, content)) {
    const name = (content.match(/export\s+(?:default\s+)?function\s+(use[A-Z]\w*)/) || [])[1];
    if (name) hooks.push({ name, path: rel, imports: extractImports(content) });
  }
}

const manifest = { components, hooks, apiRoutes };
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(manifest, null, 2));
console.log(`✓ Wrote ${OUT}`);
console.log(`  ${components.length} components, ${hooks.length} hooks, ${apiRoutes.length} routes`);
