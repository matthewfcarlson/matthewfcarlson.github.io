// Fails the build if a page's draft status disagrees with its path:
//   - draft pages MUST have a "_" prefixed path segment (e.g. projects/_jukebox)
//   - published pages MUST NOT
// Run automatically by `npm run build` (the Cloudflare build command).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = new URL("../content", import.meta.url).pathname;
const errors = [];

function walk(dir) {
  const entries = readdirSync(dir);
  const hasIndex = entries.includes("index.md");
  for (const name of entries) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) { walk(full); continue; }
    if (!name.endsWith(".md")) continue;
    // Other .md files inside a page bundle are resources, not pages
    if (hasIndex && name !== "index.md") continue;
    check(full, name);
  }
}

function check(file, name) {
  const rel = relative(root, file);
  const segments = rel.split(sep).slice(0, -1);
  if (name !== "index.md" && name !== "_index.md") segments.push(name);
  const underscored = segments.some((s) => s.startsWith("_"));
  const fm = readFileSync(file, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const draft = !!fm && /^draft:\s*true\s*$/m.test(fm[1]);
  if (draft && !underscored) errors.push(`${rel}: is a draft but its path has no "_" prefix`);
  if (!draft && underscored) errors.push(`${rel}: is published but its path has a "_" prefix`);
}

walk(root);
if (errors.length) {
  console.error("Content check failed:\n  " + errors.join("\n  "));
  process.exit(1);
}
console.log("Content check passed.");
