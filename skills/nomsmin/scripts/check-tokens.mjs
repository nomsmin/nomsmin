#!/usr/bin/env node
// Nomsmin design-token linter. Node 18+, no dependencies.
// Usage: node check-tokens.mjs [project-dir] [--json]
// Fails (exit 2) if raw hex / rgb() / hsl() colour literals appear in UI code
// outside theme.css (comments and data:image URIs are ignored).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CODE_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".scss", ".mdx"]);
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "dist", "build", "out", "coverage", "docs"]);
const RAW_COLOR = /(#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(\s*\d)/g;

function stripCommentsAndDataUris(src) {
  return src
    .replace(/data:image\/[^"'`\s)]+/gi, "")
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:\\])\/\/.*$/gm, "$1");
}

export function scanRawColors(projectDir) {
  const root = path.resolve(projectDir);
  const roots = ["src/app", "src/components", "src/modules", "app", "components"]
    .map((r) => path.join(root, r))
    .filter((p) => { try { fs.accessSync(p); return true; } catch { return false; } });

  const findings = [];
  let scannedFiles = 0;

  const walk = (dir) => {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) walk(full);
      } else if (e.isFile() && CODE_EXT.has(path.extname(e.name))) {
        const rel = path.relative(root, full).split(path.sep).join("/");
        if (/(^|\/)theme\.css$/.test(rel) || /(^|\/)emails?\//.test(rel)) continue; // theme.css owns tokens; emails lock light hex
        scannedFiles++;
        let text = "";
        try { text = fs.readFileSync(full, "utf8"); } catch { continue; }
        const cleaned = stripCommentsAndDataUris(text);
        const lines = cleaned.split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (/nomsmin-allow-color/i.test(text.split(/\r?\n/)[i] || "")) continue;
          const matches = [...line.matchAll(RAW_COLOR)].map((m) => m[0]);
          if (matches.length) {
            findings.push({ file: rel, line: i + 1, values: [...new Set(matches)] });
          }
        }
      }
    }
  };

  roots.forEach(walk);
  return { root, scannedFiles, findings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const asJson = args.includes("--json");
  const target = args.find((a) => !a.startsWith("--")) || process.cwd();
  const res = scanRawColors(target);
  if (asJson) {
    console.log(JSON.stringify(res, null, 2));
  } else if (res.findings.length === 0) {
    console.log(`✓ No raw colours outside theme.css (${res.scannedFiles} UI file(s) scanned).`);
  } else {
    console.log(`✗ Found ${res.findings.length} raw colour literal(s) outside src/styles/theme.css:`);
    for (const f of res.findings.slice(0, 40)) {
      console.log(`  - ${f.file}:${f.line} → ${f.values.join(", ")}`);
    }
    if (res.findings.length > 40) console.log(`  … and ${res.findings.length - 40} more`);
    console.log("Use tokens from theme.css (e.g. var(--primary), bg-primary, text-text-muted).");
  }
  process.exit(res.findings.length ? 2 : 0);
}
