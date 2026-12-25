#!/usr/bin/env node
// Nomsmin blueprint tool. Node 18+, no dependencies.
//
//   node blueprint.mjs init           <project-dir> --name <site> [--type store|saas|booking|content] [--level basic|intermediate|advanced] [--preset <id>]
//   node blueprint.mjs init-lean      <project-dir> ... (same as init --level basic)
//   node blueprint.mjs validate       <project-dir | blueprint.json>
//   node blueprint.mjs render         <project-dir | blueprint.json> [--out <dir>] [--html-file <path>] [--fragment]
//   node blueprint.mjs slice          <project-dir | blueprint.json> --phase <0-9>
//   node blueprint.mjs context        <project-dir | blueprint.json> --phase <0-9>
//   node blueprint.mjs impact         <project-dir | blueprint.json> <node-id>
//   node blueprint.mjs brief          <project-dir> [--out <file>]
//   node blueprint.mjs check          <project-dir> [--update]
//   node blueprint.mjs drift          <project-dir>
//   node blueprint.mjs theme-css      <project-dir | blueprint.json> [--out <file>]
//   node blueprint.mjs scaffold       <project-dir> [--dry-run] [--force]
//   node blueprint.mjs scaffold-tests <project-dir | blueprint.json> [--kind security|features|integration|ai] [--out <file>]
//   node blueprint.mjs ingest-results <project-dir> <vitest-or-playwright-report.json> [--kind security|features] [--target <url>]
//   node blueprint.mjs ai-tools       <project-dir | blueprint.json>   (writes docs/nomsmin/ai-tools.json for the dashboard AI box)
//   node blueprint.mjs ingest-perf    <project-dir> <lighthouse.json | load-test.json> [--page <name>]
//   node blueprint.mjs readiness      <project-dir> [--md]   (six launch checks beyond security; writes readiness.json)
//   node blueprint.mjs roadmap        <project-dir | blueprint.json> [--out <file>]   (writes docs/nomsmin/roadmap.md)
//   node blueprint.mjs incident       <add|resolve|list> <project-dir> [flags]
//   node blueprint.mjs gate           <project-dir> [--certified] [--launch]
//   node blueprint.mjs tests          <project-dir | blueprint.json>
//   node blueprint.mjs certify        <project-dir> [--verify]   (needs docs/nomsmin/security-results.json)
//
// The blueprint lives at <project>/docs/nomsmin/blueprint.json (see references/blueprint.md).
// render writes blueprint.html (interactive visual map, works offline) and blueprint.md
// (readable version that Graphify also ingests) next to the JSON.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  ADVANCED_PHASES, initBlueprint, normaliseTrack, trackInfo, motionLevel,
  stripComments, hasExecutablePermissionCheck, detectThinPageViolations,
  renderImpact, renderContext, renderSessionBrief, runDrift,
  scaffoldProject, renderScaffoldTests, renderFeatureTests, ingestTestResults,
  loadIncidents, addIncident, resolveIncident, runReleaseGate,
} from "./brain.mjs";
import { buildReadiness, readinessMarkdown, ingestPerf, readinessGateFailures } from "./readiness.mjs";
import { buildRoadmap, renderRoadmapMd } from "./roadmap.mjs";
import { aiBoxChecks, aiToolsManifest, renderAiTests, renderIntegrationTests } from "./ai-box.mjs";
import { spawnSync } from "node:child_process";

const argv = process.argv.slice(2);
const cmd = argv[0];
// For `incident <subcmd> <project> ...`, target is argv[2]; otherwise argv[1]
const subCmd = cmd === "incident" ? argv[1] : null;
const target = cmd === "incident" ? argv[2] : argv[1];
const rest = cmd === "incident" ? argv.slice(3) : argv.slice(2);
const opt = (name) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : undefined; };
const flag = (name) => rest.includes(`--${name}`);
const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };

const PHASES = ADVANCED_PHASES;
const TYPES = {
  page: { layer: 0, name: "Page" }, section: { layer: 1, name: "Section" }, action: { layer: 2, name: "Action" },
  permission: { layer: 3, name: "Permission" }, table: { layer: 4, name: "Data table" }, event: { layer: 5, name: "Event" },
  email: { layer: 6, name: "Email" }, job: { layer: 6, name: "Background job" }, service: { layer: 6, name: "Outside service" },
};
const LINK_RULES = {
  shows: [["page"], ["section"]],
  links: [["page"], ["page"]],
  calls: [["page", "section"], ["action"]],
  requires: [["page", "section", "action"], ["permission"]],
  reads: [["page", "section", "action", "job", "email"], ["table"]],
  writes: [["action", "job"], ["table"]],
  emits: [["action", "job"], ["event"]],
  triggers: [["event"], ["email", "job", "action"]],
  uses: [["action", "job", "email"], ["service"]],
};
const STATUSES = ["planned", "building", "built", "tested"];
const AREAS = ["storefront", "account", "admin", "system"];
const AREA_ACCESS = { storefront: "public", account: "user", admin: "staff", system: "system" };

function usage(code = 1) {
  console.log("Usage: node blueprint.mjs <init|init-lean|validate|render|slice|context|impact|brief|check|drift|theme-css|scaffold|scaffold-tests|ingest-results|ingest-perf|readiness|roadmap|incident|gate|tests|certify|ai-tools> <project-dir|blueprint.json> [options]");
  process.exit(code);
}
if (!cmd || !target || ["-h", "--help"].includes(cmd)) usage(cmd ? 0 : 1);

const NOMSMIN_VERSION = ((() => { try { return fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "SKILL.md"), "utf8"); } catch { return ""; } })().match(/version:\s*"?([\d.]+)/) || [])[1] || "?";

// init / init-lean create a starter blueprint before loading it
const IS_INIT = cmd === "init" || cmd === "init-lean";
if (IS_INIT) {
  const dir = path.resolve(target);
  const level = cmd === "init-lean" ? "basic" : opt("level");
  if (level && !["basic", "intermediate", "advanced", "lean", "full", "medium"].includes(level)) { console.error(`--level must be basic, intermediate or advanced (got "${level}")`); process.exit(1); }
  const { outPath, bp } = initBlueprint(dir, {
    name: opt("name") || path.basename(dir),
    type: opt("type") || "store",
    preset: opt("preset") || "swiss-saas",
    description: opt("description") || "",
    level,
  });
  console.log(`✓ Created ${trackInfo(bp.track).summary} blueprint at ${path.relative(process.cwd(), outPath) || outPath}`);
}

// ---------- load + normalise ----------
const jsonPath = target.endsWith(".json") ? path.resolve(target)
  : [path.resolve(target, "docs", "nomsmin", "blueprint.json"), path.resolve(target, "docs", "nodmin", "blueprint.json")].find((p) => exists(p)) || path.resolve(target, "docs", "nomsmin", "blueprint.json"); // also reads projects started as "Nodmin"
const projectDir = target.endsWith(".json") ? path.resolve(path.dirname(jsonPath), "..", "..") : path.resolve(target);
if (!exists(jsonPath)) { console.error(`No blueprint found at ${jsonPath}`); process.exit(1); }
let raw;
try { raw = JSON.parse(fs.readFileSync(jsonPath, "utf8")); }
catch (e) { console.error(`blueprint.json is not valid JSON: ${e.message}`); process.exit(1); }

function normalise(bp) {
  const nodes = (bp.nodes || []).map((n) => ({ status: "planned", ...n }));
  const links = (bp.links || []).map((l) => Array.isArray(l) ? { from: l[0], type: l[1], to: l[2] } : { ...l });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out = new Map(nodes.map((n) => [n.id, []]));
  const inn = new Map(nodes.map((n) => [n.id, []]));
  for (const l of links) {
    if (out.has(l.from)) out.get(l.from).push(l);
    if (inn.has(l.to)) inn.get(l.to).push(l);
  }
  for (const n of nodes) {
    if (n.type === "section" && !n.area) {
      const shownBy = (inn.get(n.id) || []).find((l) => l.type === "shows" && byId.get(l.from));
      n.area = shownBy ? byId.get(shownBy.from).area : "storefront";
      if (n.phase === undefined && shownBy) n.phase = byId.get(shownBy.from).phase;
    }
    if (!n.area) n.area = ["page", "action"].includes(n.type) ? "storefront" : "system";
    if (["page", "action"].includes(n.type) && !n.access) n.access = AREA_ACCESS[n.area] || "public";
  }
  return { meta: { site: bp.site || "Untitled site", track: normaliseTrack(bp.track), updated: bp.updated || "", description: bp.description || "", brand: bp.brand || null, design: bp.design || null, roadmap: bp.roadmap || null, ai_box: bp.ai_box }, nodes, links, byId, out, inn };
}
const BP = normalise(raw);
const TRACK = trackInfo(BP.meta.track);
const ACTIVE_PHASES = TRACK.phases;
const MAX_PHASE = TRACK.maxPhase;

// ---------- brand defaults, contrast & theme.css ----------
const DEFAULT_TYPOGRAPHY = {
  display:   { label: "Display (hero)",  font: "display", minSize: "2.75rem",  size: "5.5rem",    weight: 600, lineHeight: 1.0,  letterSpacing: "-0.04em" },
  h1:        { label: "Heading",         font: "display", minSize: "2rem",     size: "3.5rem",    weight: 600, lineHeight: 1.08, letterSpacing: "-0.03em" },
  h2:        { label: "Medium heading",  font: "display", minSize: "1.375rem", size: "1.75rem",   weight: 600, lineHeight: 1.22, letterSpacing: "-0.015em" },
  h3:        { label: "Small heading",   font: "display", minSize: "1.125rem", size: "1.25rem",   weight: 600, lineHeight: 1.3,  letterSpacing: "-0.01em" },
  body1:     { label: "Body 1",          font: "body",    minSize: "1rem",     size: "1.125rem",  weight: 400, lineHeight: 1.6,  letterSpacing: "0em" },
  body2:     { label: "Body 2",          font: "body",    minSize: "0.875rem", size: "0.9375rem", weight: 400, lineHeight: 1.55, letterSpacing: "0em" },
  paragraph: { label: "Paragraph",       font: "body",    minSize: "0.9375rem",size: "1rem",      weight: 400, lineHeight: 1.65, letterSpacing: "0em" },
  caption:   { label: "Caption / Label", font: "body",    minSize: "0.75rem",  size: "0.8125rem", weight: 500, lineHeight: 1.4,  letterSpacing: "0.01em" },
};
const MOTION_LEVELS = ["basic", "intermediate", "advanced"];
const DEFAULT_BRAND = {
  name: "", tagline: "", mode: "auto", adminTheme: "neutral-accent",
  logo: { light: "", dark: "", favicon: "", alt: "" },
  fonts: { display: "Inter", body: "Inter", mono: "DM Mono" },
  typography: DEFAULT_TYPOGRAPHY,
  colors: { background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#2140e8", accent: "#0a0a0a", focus: "#2140e8" },
  dark:   { background: "#0a0a0a", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#6b80ff", accent: "#f4f4f0", focus: "#6b80ff" },
  status: { success: "#1f884d", warning: "#b7791f", danger: "#c53030", info: "#2563eb" },
  shape:  { radiusSm: "8px", radiusMd: "10px", radiusLg: "16px", borderWidth: "1px", spaceBase: "4px" },
  motion: { preset: "crisp" },
};
function normaliseBrand(b, siteName) {
  const src = b || {};
  const typography = {};
  for (const [k, def] of Object.entries(DEFAULT_TYPOGRAPHY)) {
    typography[k] = { ...def, ...(src.typography?.[k] || {}) };
  }
  const colors = { ...DEFAULT_BRAND.colors, ...(src.colors || {}) };
  if (!src.colors?.focus && src.colors?.primary) colors.focus = src.colors.primary;
  const dark = { ...DEFAULT_BRAND.dark, ...(src.dark || {}) };
  if (!src.dark?.focus && src.dark?.primary) dark.focus = src.dark.primary;
  return {
    name: src.name || siteName || "Untitled site",
    tagline: src.tagline || "",
    mode: src.mode || "auto",
    adminTheme: src.adminTheme || "neutral-accent",
    logo: { ...DEFAULT_BRAND.logo, alt: src.name || siteName || "", ...(src.logo || {}) },
    fonts: { ...DEFAULT_BRAND.fonts, ...(src.fonts || {}) },
    typography,
    colors,
    dark,
    status: { ...DEFAULT_BRAND.status, ...(src.status || {}) },
    shape: { ...DEFAULT_BRAND.shape, ...(src.shape || {}) },
    motion: { ...DEFAULT_BRAND.motion, ...(src.motion || {}) },
  };
}
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
function luminance(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
function onColor(hex) { return HEX.test(hex) ? (contrast("#ffffff", hex) >= contrast("#111111", hex) ? "#ffffff" : "#111111") : "#ffffff"; }
// pairs: [foreground key, background key, minimum ratio, plain-words name]
const BRAND_PAIRS = [
  ["text", "background", 4.5, "body text"],
  ["muted", "background", 4.5, "secondary text"],
  ["text", "surface", 4.5, "body text on surface"],
  ["muted", "surface", 4.5, "secondary text on surface"],
  ["primary", "background", 3, "primary colour (links, buttons, focus)"],
  ["accent", "background", 3, "accent colour"],
  ["focus", "background", 3, "focus ring"],
];
function brandChecks(brand) {
  if (!brand) return [];
  const rows = [];
  for (const [themeName, palette] of [["light", brand.colors], ["dark", brand.dark]]) {
    if (!palette) continue;
    for (const [fg, bg, min, name] of BRAND_PAIRS) {
      if (!palette[fg] || !palette[bg]) continue;
      if (!HEX.test(palette[fg]) || !HEX.test(palette[bg])) { rows.push({ theme: themeName, name, fg: palette[fg], bg: palette[bg], ratio: null, min, ok: false, bad: true }); continue; }
      const ratio = contrast(palette[fg], palette[bg]);
      rows.push({ theme: themeName, name, fg: palette[fg], bg: palette[bg], ratio, min, ok: ratio >= min });
    }
    if (palette.primary && HEX.test(palette.primary)) {
      const onPrimary = onColor(palette.primary);
      const ratio = contrast(onPrimary, palette.primary);
      rows.push({ theme: themeName, name: `button text on primary (${onPrimary === "#ffffff" ? "white" : "near-black"})`, fg: onPrimary, bg: palette.primary, ratio, min: 4.5, ok: ratio >= 4.5 });
    }
  }
  if (brand.status) {
    for (const [k, val] of Object.entries(brand.status)) {
      if (val && !HEX.test(val)) rows.push({ theme: "status", name: `status.${k}`, fg: val, bg: "#ffffff", ratio: null, min: 3, ok: false, bad: true });
    }
  }
  return rows;
}
// Fluid size: grows in a straight line from minSize at a 360px screen to size at 1440px, then stops.
function fluidSize(min, max) {
  const toRem = (v) => { const m = String(v || "").trim().match(/^(-?[\d.]+)(rem|px)$/); return m ? (m[2] === "px" ? Number(m[1]) / 16 : Number(m[1])) : null; };
  const a = toRem(min), b = toRem(max);
  if (!min || min === max) return max;
  if (a === null || b === null || b <= a) return `clamp(${min}, calc(${min} + 0.8vw), ${max})`;
  return `clamp(${min}, calc(${+a.toFixed(4)}rem + ${+((b - a) / 67.5).toFixed(5)} * (100vw - 22.5rem)), ${max})`;
}
function renderThemeCss(bp) {
  const b = normaliseBrand(bp.meta.brand, bp.meta.site);
  const c = b.colors, d = b.dark, st = b.status, sh = b.shape, f = b.fonts, ty = b.typography;
  const basePx = parseFloat(sh.spaceBase) || 4;
  const preset = b.motion?.preset || "crisp";
  const level = motionLevel(bp);
  const dur = preset === "smooth" ? ["120ms", "180ms", "240ms", "340ms", "440ms"] : preset === "reduced" ? ["0.01ms", "0.01ms", "120ms", "150ms", "180ms"] : ["100ms", "150ms", "200ms", "300ms", "400ms"];
  const mv = preset === "smooth" ? { enter: "480ms", distance: "8px", blur: "6px", stagger: "60ms", press: "0.97" } : preset === "reduced" ? { enter: "150ms", distance: "0px", blur: "0px", stagger: "0ms", press: "1" } : { enter: "400ms", distance: "8px", blur: "4px", stagger: "40ms", press: "0.97" };
  const fontVar = (role) => role === "display" ? "var(--font-display)" : role === "mono" ? "var(--font-mono)" : "var(--font-body)";
  const lines = [
    `/* Generated by Nomsmin from docs/nomsmin/blueprint.json (${b.name}).`,
    `   Single source of truth for design tokens. No raw hex colours outside this file. */`,
    "",
    ":root {",
    "  /* Brand and surface colours (light) */",
    `  --bg: ${c.background};`,
    `  --surface: ${c.surface};`,
    `  --surface-2: ${c.surface2};`,
    `  --text: ${c.text};`,
    `  --text-muted: ${c.muted};`,
    `  --border: ${c.border};`,
    `  --primary: ${c.primary};`,
    `  --primary-contrast: ${onColor(c.primary)};`,
    `  --accent: ${c.accent};`,
    `  --accent-contrast: ${onColor(c.accent)};`,
    `  --focus: ${c.focus || c.primary};`,
    "",
    "  /* Semantic status colours (fixed, never brand-coloured) */",
    `  --success: ${st.success};`,
    `  --warning: ${st.warning};`,
    `  --danger: ${st.danger};`,
    `  --info: ${st.info};`,
    "",
    "  /* Font families (load via next/font in layout.tsx) */",
    `  --font-display: "${f.display}", system-ui, sans-serif;`,
    `  --font-body: "${f.body}", system-ui, sans-serif;`,
    `  --font-mono: "${f.mono}", ui-monospace, SFMono-Regular, Menlo, monospace;`,
    "",
    "  /* Type scale: Heading, Medium heading, Small heading, Body 1, Body 2, Paragraph, Caption */",
    ...Object.entries(ty).flatMap(([k, t]) => {
      const sz = fluidSize(t.minSize, t.size);
      return [
        `  --type-${k}-font: ${fontVar(t.font)};`,
        `  --type-${k}-size: ${sz};`,
        `  --type-${k}-weight: ${t.weight};`,
        `  --type-${k}-leading: ${t.lineHeight};`,
        `  --type-${k}-tracking: ${t.letterSpacing};`,
      ];
    }),
    "",
    "  /* Shape and spacing */",
    `  --radius-sm: ${sh.radiusSm};`,
    `  --radius-md: ${sh.radiusMd};`,
    `  --radius-lg: ${sh.radiusLg};`,
    "  --radius-full: 9999px;",
    `  --border-width: ${sh.borderWidth};`,
    "  --shadow-1: 0 1px 2px rgba(0, 0, 0, 0.05);",
    "  --shadow-2: 0 4px 12px rgba(0, 0, 0, 0.08);",
    "  --shadow-3: 0 12px 32px rgba(0, 0, 0, 0.12);",
    ...[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => `  --space-${n}: ${n * basePx}px;`),
    "",
    `  /* Motion tokens (level: ${level}, feel: ${preset}; see references/motion.md) */`,
    `  --duration-instant: ${dur[0]};`,
    `  --duration-fast: ${dur[1]};`,
    `  --duration-normal: ${dur[2]};`,
    `  --duration-slow: ${dur[3]};`,
    `  --duration-sheet: ${dur[4]};`,
    `  --duration-enter: ${mv.enter};`,
    "  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);",
    "  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);",
    "  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);",
    `  --enter-distance: ${mv.distance};`,
    `  --enter-blur: ${mv.blur};`,
    `  --stagger: ${mv.stagger};`,
    `  --press-scale: ${mv.press};`,
    "}",
    "",
    '@media (prefers-color-scheme: dark) {',
    '  :root:not([data-theme="light"]) {',
    `    --bg: ${d.background};`,
    `    --surface: ${d.surface};`,
    `    --surface-2: ${d.surface2};`,
    `    --text: ${d.text};`,
    `    --text-muted: ${d.muted};`,
    `    --border: ${d.border};`,
    `    --primary: ${d.primary};`,
    `    --primary-contrast: ${onColor(d.primary)};`,
    `    --accent: ${d.accent};`,
    `    --accent-contrast: ${onColor(d.accent)};`,
    `    --focus: ${d.focus || d.primary};`,
    "    color-scheme: dark;",
    "  }",
    "}",
    "",
    '[data-theme="dark"] {',
    `  --bg: ${d.background};`,
    `  --surface: ${d.surface};`,
    `  --surface-2: ${d.surface2};`,
    `  --text: ${d.text};`,
    `  --text-muted: ${d.muted};`,
    `  --border: ${d.border};`,
    `  --primary: ${d.primary};`,
    `  --primary-contrast: ${onColor(d.primary)};`,
    `  --accent: ${d.accent};`,
    `  --accent-contrast: ${onColor(d.accent)};`,
    `  --focus: ${d.focus || d.primary};`,
    "  color-scheme: dark;",
    "}",
    "",
    "/* Tailwind CSS v4 token bridge */",
    "@theme inline {",
    "  --color-bg: var(--bg);",
    "  --color-surface: var(--surface);",
    "  --color-surface-2: var(--surface-2);",
    "  --color-text: var(--text);",
    "  --color-text-muted: var(--text-muted);",
    "  --color-border: var(--border);",
    "  --color-primary: var(--primary);",
    "  --color-primary-contrast: var(--primary-contrast);",
    "  --color-accent: var(--accent);",
    "  --color-accent-contrast: var(--accent-contrast);",
    "  --color-focus: var(--focus);",
    "  --color-success: var(--success);",
    "  --color-warning: var(--warning);",
    "  --color-danger: var(--danger);",
    "  --color-info: var(--info);",
    "  --font-display: var(--font-display);",
    "  --font-sans: var(--font-body);",
    "  --font-mono: var(--font-mono);",
    "  --radius-sm: var(--radius-sm);",
    "  --radius-md: var(--radius-md);",
    "  --radius-lg: var(--radius-lg);",
    "}",
    "",
    "/* Semantic typography roles */",
    ...Object.keys(ty).map((k) => `.type-${k} { font-family: var(--type-${k}-font); font-size: var(--type-${k}-size); font-weight: var(--type-${k}-weight); line-height: var(--type-${k}-leading); letter-spacing: var(--type-${k}-tracking); }`),
    "",
    "@media (prefers-reduced-motion: reduce) {",
    "  :root { --enter-distance: 0px; --enter-blur: 0px; --stagger: 0ms; --press-scale: 1; --duration-slow: 150ms; --duration-sheet: 200ms; }",
    "  *, *::before, *::after {",
    "    animation-duration: 0.01ms !important;",
    "    animation-iteration-count: 1 !important;",
    "    scroll-behavior: auto !important;",
    "  }",
    "  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }",
    "}",
    "",
  ];
  return lines.join("\n");
}

// ---------- validate ----------
function validate(bp) {
  const errors = [], warnings = [];
  const seen = new Set();
  for (const n of bp.nodes) {
    if (!n.id) { errors.push(`A node has no id: ${JSON.stringify(n).slice(0, 80)}`); continue; }
    if (seen.has(n.id)) errors.push(`Duplicate id: ${n.id}`);
    seen.add(n.id);
    if (!TYPES[n.type]) errors.push(`${n.id}: unknown type "${n.type}" (use ${Object.keys(TYPES).join(", ")})`);
    if (!n.label) errors.push(`${n.id}: missing label`);
    if (!STATUSES.includes(n.status)) errors.push(`${n.id}: status "${n.status}" isn't one of ${STATUSES.join(", ")}`);
    if (!AREAS.includes(n.area)) errors.push(`${n.id}: area "${n.area}" isn't one of ${AREAS.join(", ")}`);
    if (n.phase !== undefined && !(Number.isInteger(n.phase) && n.phase >= 0 && n.phase <= MAX_PHASE)) errors.push(`${n.id}: phase must be a whole number 0-${MAX_PHASE} (${TRACK.summary})`);
    if (n.parent !== undefined && n.parent !== null) {
      const p = bp.byId.get(n.parent);
      if (!p) errors.push(`${n.id}: parent "${n.parent}" doesn't exist`);
      else if (p.type !== "page") errors.push(`${n.id}: parent "${n.parent}" isn't a page`);
    }
  }
  // parent cycles
  for (const n of bp.nodes.filter((x) => x.type === "page")) {
    const chain = new Set([n.id]);
    let cur = bp.byId.get(n.parent);
    while (cur) {
      if (chain.has(cur.id)) { errors.push(`${n.id}: parent chain loops back to ${cur.id}`); break; }
      chain.add(cur.id);
      cur = bp.byId.get(cur.parent);
    }
  }
  for (const l of bp.links) {
    const a = bp.byId.get(l.from), b = bp.byId.get(l.to), rule = LINK_RULES[l.type];
    const label = `[${l.from} ${l.type} ${l.to}]`;
    if (!rule) { errors.push(`${label}: unknown link type (use ${Object.keys(LINK_RULES).join(", ")})`); continue; }
    if (!a) { errors.push(`${label}: "${l.from}" doesn't exist`); continue; }
    if (!b) { errors.push(`${label}: "${l.to}" doesn't exist`); continue; }
    if (!rule[0].includes(a.type) || !rule[1].includes(b.type)) errors.push(`${label}: "${l.type}" goes from ${rule[0].join("/")} to ${rule[1].join("/")}, not ${a.type} to ${b.type}`);
  }
  const has = (id, type, dir = "out") => (bp[dir].get(id) || []).some((l) => l.type === type);
  const requiresUp = (page) => { let cur = page; while (cur) { if (has(cur.id, "requires")) return true; cur = bp.byId.get(cur.parent); } return false; };
  for (const n of bp.nodes) {
    if (n.type === "page" && n.access === "staff" && !requiresUp(n)) errors.push(`${n.id}: staff page with no permission (add a "requires" link on it or a parent page)`);
    if (n.type === "action" && n.access === "staff" && !has(n.id, "requires")) errors.push(`${n.id}: staff action with no permission. Every staff action checks a permission on the server`);
    if (n.type === "action" && n.access === "system" && !n.verify) errors.push(`${n.id}: system action needs "verify" (how the request is trusted: signature, provider API check…)`);
    if (n.type === "section" && !has(n.id, "shows", "inn")) errors.push(`${n.id}: no page shows this section`);
    if (n.type === "event" && !has(n.id, "triggers")) warnings.push(`${n.id}: event triggers nothing`);
    if (n.type === "event" && !has(n.id, "emits", "inn")) warnings.push(`${n.id}: nothing emits this event`);
    if (n.type === "table" && !(bp.inn.get(n.id) || []).length) warnings.push(`${n.id}: nothing reads or writes this table`);
    if (n.type === "page" && !n.parent && n.route !== "/" && !has(n.id, "links", "inn")) warnings.push(`${n.id}: page can't be reached (no parent and nothing links to it)`);
  }
  const missing = (field) => bp.nodes.filter((n) => ["page", "action"].includes(n.type) && (n[field] === undefined || n[field] === "")).map((n) => n.id);
  for (const f of ["file", "phase", "about"]) {
    const m = missing(f);
    if (m.length) warnings.push(`${m.length} page/action node(s) have no "${f}": ${m.slice(0, 8).join(", ")}${m.length > 8 ? "…" : ""}`);
  }
  const ml = bp.meta.brand?.motion?.level;
  if (ml !== undefined && !MOTION_LEVELS.includes(ml)) errors.push(`brand.motion.level "${ml}" isn't one of ${MOTION_LEVELS.join(", ")}`);
  const mp = bp.meta.brand?.motion?.preset;
  if (mp !== undefined && !["crisp", "smooth", "reduced"].includes(mp)) warnings.push(`brand.motion.preset "${mp}" isn't one of crisp, smooth, reduced (crisp is used)`);
  for (const r of brandChecks(bp.meta.brand)) {
    if (r.bad) errors.push(`brand (${r.theme}): "${r.fg}" or "${r.bg}" isn't a #hex colour`);
    else if (!r.ok) warnings.push(`brand (${r.theme}): ${r.name} is ${r.ratio.toFixed(2)}:1 on its background, needs ${r.min}:1 (${r.fg} on ${r.bg})`);
  }
  const ai = aiBoxChecks(bp, bp.meta.ai_box);
  errors.push(...ai.errors); warnings.push(...ai.warnings);
  const dz = bp.meta.design;
  if (dz) {
    if (dz.directions !== undefined && !Array.isArray(dz.directions)) errors.push("design.directions must be a list");
    for (const [i, d] of (Array.isArray(dz.directions) ? dz.directions : []).entries()) if (!d || !d.name) errors.push(`design.directions[${i}] needs a name`);
    if (dz.chosen && !(dz.directions || []).some((d) => d && d.name === dz.chosen)) warnings.push(`design.chosen "${dz.chosen}" isn't one of the directions`);
    const rv = dz.review;
    if (rv !== undefined && (typeof rv !== "object" || rv === null)) errors.push("design.review must be an object (written by design-review.mjs)");
    else if (rv && rv.mode !== undefined && !["board", "figma"].includes(rv.mode)) warnings.push(`design.review.mode "${rv.mode}" isn't board or figma`);
    if (/#[0-9a-f]{3,8}\b/i.test(JSON.stringify({ ...dz, review: undefined }))) warnings.push("design: directions describe colour roles; the site's colours live in brand.colors");
  }
  return { errors, warnings };
}

// staff actions with no permission, used to paint problems red in the visual map
function problemIds(bp) {
  return bp.nodes.filter((n) => n.type === "action" && n.access === "staff" && !(bp.out.get(n.id) || []).some((l) => l.type === "requires")).map((n) => n.id);
}

// ---------- pretty JSON writer (one node / link per line keeps diffs readable) ----------
function writeBlueprint(file, bp) {
  const src = bp || raw;
  const keyOrder = ["id", "type", "label", "area", "access", "route", "parent", "file", "symbol", "phase", "status", "verify", "about"];
  const nodeLine = (n) => {
    const o = {};
    for (const k of keyOrder) if (n[k] !== undefined) o[k] = n[k];
    for (const k of Object.keys(n)) if (!(k in o)) o[k] = n[k];
    return "    " + JSON.stringify(o);
  };
  const brandLines = src.brand ? [`  "brand": ${JSON.stringify(src.brand, null, 2).split("\n").map((l, i) => (i === 0 ? l : "  " + l)).join("\n")},`] : [];
  const designLines = src.design ? [`  "design": ${JSON.stringify(src.design, null, 2).split("\n").map((l, i) => (i === 0 ? l : "  " + l)).join("\n")},`] : [];
  const reserved = new Set(["nomsmin_blueprint", "site", "updated", "description", "brand", "design", "nodes", "links"]);
  const extraLines = Object.keys(src)
    .filter((k) => !reserved.has(k))
    .map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(src[k])},`);
  const text = [
    "{",
    `  "nomsmin_blueprint": ${JSON.stringify(src.nomsmin_blueprint ?? 1)},`,
    `  "site": ${JSON.stringify(src.site || "")},`,
    `  "updated": ${JSON.stringify(new Date().toISOString().slice(0, 10))},`,
    ...(src.description ? [`  "description": ${JSON.stringify(src.description)},`] : []),
    ...brandLines,
    ...designLines,
    ...extraLines,
    `  "nodes": [`,
    (src.nodes || []).map(nodeLine).join(",\n"),
    "  ],",
    `  "links": [`,
    (src.links || []).map((l) => "    " + JSON.stringify(Array.isArray(l) ? l : [l.from, l.type, l.to])).join(",\n"),
    "  ]",
    "}",
    "",
  ].join("\n");
  fs.writeFileSync(file, text);
}

// ---------- story text (shared idea with the client renderer) ----------
const lbl = (bp, id) => bp.byId.get(id)?.label || id;
const outOf = (bp, id, type) => (bp.out.get(id) || []).filter((l) => l.type === type).map((l) => l.to);
const inOf = (bp, id, type) => (bp.inn.get(id) || []).filter((l) => l.type === type).map((l) => l.from);

// ---------- markdown (readable + Graphify-friendly) ----------
function renderMarkdown(bp, v) {
  const L = [];
  const mid = (id) => id.replace(/[^A-Za-z0-9]/g, "_");
  const count = (t) => bp.nodes.filter((n) => n.type === t).length;
  L.push(`# Blueprint: ${bp.meta.site}`, "");
  L.push(`> Generated by Nomsmin from \`blueprint.json\`${bp.meta.updated ? ` (updated ${bp.meta.updated})` : ""}. Edit the JSON and re-render; don't edit this file.`, "");
  if (bp.meta.description) L.push(bp.meta.description, "");
  L.push(`**${count("page")} pages · ${count("section")} sections · ${count("action")} actions · ${count("permission")} permissions · ${count("table")} tables · ${count("event")} events · ${count("email") + count("job") + count("service")} follow-ups**`, "");
  if (v.errors.length) L.push(`⚠️ ${v.errors.length} validation error(s). Run \`blueprint.mjs validate\`.`, "");
  const brand = bp.meta.brand;
  if (brand) {
    const nb = normaliseBrand(brand, bp.meta.site);
    L.push("## Brand", "");
    if (nb.tagline) L.push(`- Tagline: ${nb.tagline}`);
    L.push(`- Fonts: display **${nb.fonts.display}**, body **${nb.fonts.body}**, mono **${nb.fonts.mono}**`);
    L.push(`- Theme mode: ${nb.mode} · Admin theme: ${nb.adminTheme}`);
    if (nb.logo.light || nb.logo.dark || nb.logo.favicon) {
      const logos = [nb.logo.light && `light \`${nb.logo.light.startsWith("data:") ? "(embedded)" : nb.logo.light}\``, nb.logo.dark && `dark \`${nb.logo.dark.startsWith("data:") ? "(embedded)" : nb.logo.dark}\``, nb.logo.favicon && `favicon \`${nb.logo.favicon.startsWith("data:") ? "(embedded)" : nb.logo.favicon}\``].filter(Boolean);
      L.push(`- Logos: ${logos.join(" · ")}`);
    }
    L.push("", "### Type scale", "", "| Role | Font | Size | Weight | Line height | Tracking |", "| --- | --- | --- | --- | --- | --- |");
    for (const [k, t] of Object.entries(nb.typography)) {
      L.push(`| ${t.label} (\`${k}\`) | ${t.font} | \`${t.size}\` | ${t.weight} | ${t.lineHeight} | \`${t.letterSpacing}\` |`);
    }
    L.push("", "### Contrast", "", "| Theme | Pair | Colours | Contrast | Needs |", "| --- | --- | --- | --- | --- |");
    for (const r of brandChecks(brand)) L.push(`| ${r.theme} | ${r.name} | \`${r.fg}\` on \`${r.bg}\` | ${r.ratio ? r.ratio.toFixed(2) + ":1" : "invalid"} ${r.ok ? "✓" : "✗"} | ${r.min}:1 |`);
    L.push("");
  }
  L.push("## Site map", "", "```mermaid", "flowchart LR");
  for (const area of ["storefront", "account", "admin"]) {
    const pages = bp.nodes.filter((n) => n.type === "page" && n.area === area);
    if (!pages.length) continue;
    L.push(`  subgraph ${area}[${area[0].toUpperCase() + area.slice(1)}]`);
    for (const p of pages) L.push(`    ${mid(p.id)}["${p.label.replace(/"/g, "'")}<br/><small>${(p.route || "").replace(/"/g, "'")}</small>"]`);
    L.push("  end");
  }
  for (const p of bp.nodes.filter((n) => n.type === "page" && n.parent)) L.push(`  ${mid(p.parent)} --> ${mid(p.id)}`);
  L.push("```", "");
  const groups = [["page", "Pages"], ["section", "Sections"], ["action", "Actions"], ["permission", "Permissions"], ["table", "Data tables"], ["event", "Events"], ["email", "Emails"], ["job", "Background jobs"], ["service", "Outside services"]];
  const rel = (id, type, dir, title) => {
    const ids = dir === "out" ? outOf(bp, id, type) : inOf(bp, id, type);
    return ids.length ? `- ${title}: ${ids.map((x) => `${lbl(bp, x)} (\`${x}\`)`).join(", ")}` : null;
  };
  for (const [type, title] of groups) {
    const list = bp.nodes.filter((n) => n.type === type);
    if (!list.length) continue;
    L.push(`## ${title}`, "");
    for (const n of list) {
      L.push(`### ${n.label}${n.route ? ` (\`${n.route}\`)` : ""}`);
      const facts = [`id \`${n.id}\``, `area ${n.area}`];
      if (n.access) facts.push(`access ${n.access}`);
      if (n.phase !== undefined) facts.push(`phase ${n.phase} (${ACTIVE_PHASES[n.phase] || "?"})`);
      facts.push(`status ${n.status}`);
      L.push(`- ${facts.join(" · ")}`);
      if (n.file) L.push(`- File: \`${n.file}\``);
      if (n.about) L.push(`- ${n.about}`);
      if (n.verify) L.push(`- Trusted because: ${n.verify}`);
      if (n.parent) L.push(`- Inside: ${lbl(bp, n.parent)} (\`${n.parent}\`)`);
      for (const line of [
        rel(n.id, "shows", "inn", "Shown on"), rel(n.id, "shows", "out", "Shows"), rel(n.id, "links", "out", "Links to"),
        rel(n.id, "calls", "inn", "Called from"), rel(n.id, "calls", "out", "Lets people"), rel(n.id, "requires", "out", "Requires permission"),
        rel(n.id, "requires", "inn", "Required by"), rel(n.id, "reads", "out", "Reads"), rel(n.id, "writes", "out", "Changes"),
        rel(n.id, "reads", "inn", "Read by"), rel(n.id, "writes", "inn", "Changed by"), rel(n.id, "emits", "out", "Emits"),
        rel(n.id, "emits", "inn", "Emitted by"), rel(n.id, "triggers", "out", "Triggers"), rel(n.id, "triggers", "inn", "Triggered by"),
        rel(n.id, "uses", "out", "Uses"), rel(n.id, "uses", "inn", "Used by"),
      ]) if (line) L.push(line);
      L.push("");
    }
  }
  return L.join("\n");
}

// ---------- slice (build brief for one phase) ----------
function renderSlice(bp, phase) {
  const inPhase = bp.nodes.filter((n) => n.phase === phase);
  const ids = new Set(inPhase.map((n) => n.id));
  const L = [`# Phase ${phase}: ${ACTIVE_PHASES[phase]} (build brief for ${bp.meta.site} · ${TRACK.label})`, ""];
  if (!inPhase.length) { L.push("Nothing in the blueprint is assigned to this phase."); return L.join("\n"); }
  const todo = inPhase.filter((n) => n.status === "planned" || n.status === "building");
  L.push(`${inPhase.length} items in this phase, ${todo.length} still to build. Build to these file paths. If reality differs, update blueprint.json first.`, "");
  const neighbours = new Set();
  const describe = (n) => {
    const parts = [];
    for (const [type, title] of [["shows", "shows"], ["calls", "calls"], ["requires", "requires"], ["reads", "reads"], ["writes", "writes"], ["emits", "emits"], ["triggers", "triggers"], ["uses", "uses"], ["links", "links to"]]) {
      const to = outOf(bp, n.id, type);
      to.forEach((x) => { if (!ids.has(x)) neighbours.add(x); });
      if (to.length) parts.push(`${title} ${to.map((x) => lbl(bp, x)).join(", ")}`);
    }
    const from = (bp.inn.get(n.id) || []).filter((l) => l.type !== "links").map((l) => l.from);
    from.forEach((x) => { if (!ids.has(x)) neighbours.add(x); });
    return parts.join("; ");
  };
  for (const type of Object.keys(TYPES)) {
    const list = inPhase.filter((n) => n.type === type);
    if (!list.length) continue;
    L.push(`## ${TYPES[type].name}s`);
    for (const n of list) {
      const box = n.status === "tested" || n.status === "built" ? "x" : " ";
      L.push(`- [${box}] **${n.label}**${n.route ? ` \`${n.route}\`` : ""}${n.file ? ` → \`${n.file}\`` : ""}${n.access ? ` (access: ${n.access})` : ""} · ${n.status}`);
      if (n.about) L.push(`  - ${n.about}`);
      if (n.verify) L.push(`  - Trust: ${n.verify}`);
      const d = describe(n);
      if (d) L.push(`  - ${d}`);
    }
    L.push("");
  }
  const staff = inPhase.filter((n) => n.type === "action" && n.access === "staff");
  if (staff.length) {
    L.push("## Permission checks this phase must contain (server-side)");
    for (const n of staff) L.push(`- ${n.label}: \`${outOf(bp, n.id, "requires").map((p) => lbl(bp, p)).join("` + `") || "MISSING"}\` in \`${n.file || "?"}\``);
    L.push("");
  }
  const earlier = [...neighbours].map((id) => bp.byId.get(id)).filter(Boolean);
  if (earlier.length) {
    L.push("## Connects to items outside this phase");
    for (const n of earlier.sort((a, b) => (a.phase ?? 99) - (b.phase ?? 99))) L.push(`- ${n.label} (${TYPES[n.type]?.name || n.type}, phase ${n.phase ?? "?"}, ${n.status})`);
    L.push("");
  }
  return L.join("\n");
}

// ---------- check against code ----------
function routeFromFile(rel) {
  const parts = rel.split("/");
  const appIdx = parts.lastIndexOf("app");
  const segs = parts.slice(appIdx + 1, -1).filter((s) => !/^\(.*\)$/.test(s) && !s.startsWith("@"));
  return "/" + segs.join("/");
}
function findAppFiles(dir) {
  const pages = [], apiRoutes = [];
  const roots = ["src/app", "app"].map((r) => path.join(dir, r)).filter(exists);
  const walk = (d, inApi) => {
    let entries = [];
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) {
        if (["node_modules", ".next"].includes(e.name)) continue;
        walk(full, inApi || e.name === "api");
      } else if (!inApi && /^page\.(tsx|jsx|ts|js|mdx)$/.test(e.name)) {
        pages.push(path.relative(dir, full).split(path.sep).join("/"));
      } else if (inApi && /^route\.(tsx|jsx|ts|js)$/.test(e.name)) {
        apiRoutes.push(path.relative(dir, full).split(path.sep).join("/"));
      }
    }
  };
  roots.forEach((r) => walk(r, false));
  return { pages, apiRoutes };
}
function check(bp, dir, update) {
  const report = { markBuilt: [], missingPermissionCheck: [], builtButMissing: [], unplannedPages: [], unplannedApiRoutes: [], thinPageViolations: [], plannedMissing: 0 };
  const read = (f) => { try { return fs.readFileSync(path.join(dir, f), "utf8"); } catch { return null; } };
  for (const n of bp.nodes) {
    if (!n.file || !["page", "action", "section"].includes(n.type)) continue;
    const text = read(n.file);
    if (text === null) {
      if (n.status === "built" || n.status === "tested") report.builtButMissing.push(n);
      else report.plannedMissing++;
      continue;
    }
    const code = stripComments(text);
    const symbolOk = !n.symbol || code.includes(n.symbol);
    const perms = n.type === "action" ? outOf(bp, n.id, "requires").map((p) => lbl(bp, p)) : [];
    const missingPerms = perms.filter((p) => !hasExecutablePermissionCheck(code, p, n.symbol));
    if (n.type === "action" && n.access === "staff" && missingPerms.length) report.missingPermissionCheck.push({ n, missingPerms });
    if ((n.status === "planned" || n.status === "building") && symbolOk && !missingPerms.length) report.markBuilt.push(n);
  }
  const plannedFiles = new Set(bp.nodes.filter((n) => n.file).map((n) => n.file));
  const plannedRoutes = new Set(bp.nodes.filter((n) => n.route).map((n) => n.route));
  const { pages, apiRoutes } = findAppFiles(dir);
  for (const f of pages) {
    if (plannedFiles.has(f) || plannedRoutes.has(routeFromFile(f))) continue;
    report.unplannedPages.push(`${f} (${routeFromFile(f)})`);
  }
  for (const f of apiRoutes) {
    if (plannedFiles.has(f) || plannedRoutes.has(routeFromFile(f)) || routeFromFile(f) === "/api/health") continue;
    report.unplannedApiRoutes.push(`${f} (${routeFromFile(f)})`);
  }
  report.thinPageViolations = detectThinPageViolations(dir);
  if (update && report.markBuilt.length) {
    const ids = new Set(report.markBuilt.map((n) => n.id));
    for (const n of raw.nodes) if (ids.has(n.id)) n.status = "built";
    writeBlueprint(jsonPath, raw);
  }
  const L = [`# Blueprint check: ${bp.meta.site}`, ""];
  L.push(`- ${report.markBuilt.length} item(s) ${update ? "marked" : "can be marked"} built (file exists${report.markBuilt.some((n) => n.type === "action") ? ", executable permission guard found" : ""})${report.markBuilt.length ? ": " + report.markBuilt.map((n) => n.label).join(", ") : ""}`);
  L.push(`- ${report.plannedMissing} planned file(s) don't exist yet`);
  if (report.missingPermissionCheck.length) {
    L.push("", "## ⚠️ Staff actions missing an executable server-side permission check");
    for (const { n, missingPerms } of report.missingPermissionCheck) L.push(`- ${n.label} → \`${n.file}\`${n.symbol ? ` (\`${n.symbol}\`)` : ""} must guard \`${missingPerms.join("`, `")}\``);
  }
  if (report.thinPageViolations.length) {
    L.push("", "## ⚠️ Pages importing the database directly (use src/modules/*/queries.ts instead)");
    for (const p of report.thinPageViolations) L.push(`- \`${p}\``);
  }
  if (report.builtButMissing.length) {
    L.push("", "## Marked built/tested but the file is missing");
    for (const n of report.builtButMissing) L.push(`- ${n.label} → \`${n.file}\``);
  }
  if (report.unplannedPages.length) {
    L.push("", "## Pages in the code that aren't on the map (add them to blueprint.json)");
    for (const p of report.unplannedPages) L.push(`- ${p}`);
  }
  if (report.unplannedApiRoutes.length) {
    L.push("", "## API routes in the code that aren't on the map (verify auth/validation and add to blueprint.json)");
    for (const p of report.unplannedApiRoutes) L.push(`- ${p}`);
  }
  L.push("", "Note: add a `symbol` (exported function name) to an action so Nomsmin verifies the guard inside that exact function.");
  if (update) L.push("", "Re-run `render` to refresh blueprint.html and blueprint.md.");
  return { text: L.join("\n"), report };
}

// ---------- test checklist (attack suite, generated from the blueprint) ----------
function renderTestChecklist(bp) {
  const L = [`# Attack and API test checklist: ${bp.meta.site}`, "", "Generated from blueprint.json. Write real tests for each (see references/attack-tests.md). Run against your own staging deployment.", "Record each result in docs/nomsmin/security-results.json using the id in backticks, then run `blueprint.mjs certify`.", ""];
  const staffActions = bp.nodes.filter((n) => n.type === "action" && n.access === "staff");
  const systemActions = bp.nodes.filter((n) => n.type === "action" && n.access === "system");
  const gatedPages = bp.nodes.filter((n) => n.type === "page" && (n.access === "staff" || n.access === "user"));
  const perUser = bp.nodes.filter((n) => n.type === "table" && (bp.inn.get(n.id) || []).some((l) => ["reads", "writes"].includes(l.type) && byIdArea(bp, l.from) === "account"));
  const moneyActions = bp.nodes.filter((n) => n.type === "action" && (bp.out.get(n.id) || []).some((l) => l.type === "uses" && bp.byId.get(l.to)?.type === "service") || (bp.out.get(n.id) || []).some((l) => /payment|refund|order/.test(l.to)));

  L.push("## Authorization: permission required (server-side, called directly)");
  for (const n of staffActions) L.push(`- [ ] \`authz.${n.id}\` ${n.label}: a user without \`${outOf(bp, n.id, "requires").map((p) => lbl(bp, p)).join("`/`") || "(no permission set!)"}\` calling it directly gets 403 — \`${n.file || "?"}\``);
  L.push("", "## Authorization: pages reject the wrong viewer");
  for (const n of gatedPages) L.push(`- [ ] ${n.label} (${n.route || "?"}): a ${n.access === "staff" ? "signed-out user and a client" : "signed-out user"} is rejected on the server`);
  L.push("", "## IDOR: one user can't reach another's data");
  for (const n of perUser) L.push(`- [ ] \`idor.${n.id}\` ${n.label}: user A cannot read or change user B's row by changing an id`);
  if (!perUser.length) L.push("- [ ] (no per-user tables detected; still check every id-in-URL resource by hand)");
  L.push("", "## System endpoints (webhooks, callbacks): verified and idempotent");
  for (const n of systemActions) L.push(`- [ ] \`verify.${n.id}\` ${n.label}: forged request rejected; same event twice changes state once; out-of-order handled — trust: ${n.verify ? "" : "(MISSING verify!)"} ${n.verify || ""}`);
  L.push("", "## Money paths");
  for (const n of moneyActions) L.push(`- [ ] ${n.label}: server decides the amount; no double-charge; access granted/revoked correctly`);
  L.push("", "## Always, regardless of blueprint (references/attack-tests.md)",
    "- [ ] Login rate limit, reset-token single-use, session flags and rotation",
    "- [ ] XSS payloads in every rich-text / user field are inert; strict CSP",
    "- [ ] File upload: wrong type, oversize, SVG-with-script, path traversal rejected",
    "- [ ] Mass assignment (role, price, tenantId, isVerified) ignored",
    "- [ ] Security headers, HTTPS/HSTS, no wildcard CORS, debug off, no exposed files",
    "- [ ] gitleaks clean (or rotated); no secret in the client bundle; npm audit clean",
    "- [ ] API: authn/authz/validation/status codes/pagination caps on every endpoint");
  const roles = bp.nodes.filter((n) => n.type === "permission").length;
  L.push("", `## Role matrix`, `- [ ] Table-driven test over every role × all ${roles} permissions matches the catalogue`, "- [ ] Admin cannot modify admins/super admins; last super admin can't be removed");
  L.push("", "Verdict: DO-NOT-SHIP while any high/critical item is open. Record results in docs/nomsmin/security-report.md.");
  return L.join("\n");
}
function byIdArea(bp, id) { return bp.byId.get(id)?.area; }

// ---------- HTML (visual map) ----------
const CSS = String.raw`
/* Layout: a design-tool workspace. Outline panel left, infinite canvas centre, details panel right; both panels collapse. */
:root {
  --bg: #f5f5f2; --dot: #d9d9d3; --surface: #ffffff; --surface-2: #f7f7f5; --ink: #141414; --muted: #85857f; --line: #ebebe7;
  --accent: #3a6ff8; --accent-soft: #edf2ff; --accent-ink: #ffffff; --ok: #1f9d61; --warn: #d48a00; --bad: #e0464d; --edge: #cfcfc9;
  --k-page: #3654d6; --k-section: #0f8a8c; --k-action: #c45f0c; --k-permission: #d23b6e; --k-table: #4a7a1c; --k-event: #6d45e3; --k-effect: #1b78d0;
  --k-area: #141414; --shadow: 0 1px 2px rgba(20,20,20,.04), 0 6px 20px rgba(20,20,20,.05);
  --font: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; --mono: "DM Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --bg: #111112; --dot: #26262a; --surface: #1a1a1c; --surface-2: #222225; --ink: #ededed; --muted: #9a9a9f; --line: #2c2c30;
  --accent: #7ea2ff; --accent-soft: #1f2a44; --accent-ink: #0d0d10; --ok: #3ccf87; --warn: #f2b53a; --bad: #ff6b70; --edge: #3e3e44;
  --k-page: #8098ff; --k-section: #3fc6c8; --k-action: #f3a24f; --k-permission: #ff7aa2; --k-table: #9fd068; --k-event: #ab8cff; --k-effect: #5db6f2;
  --k-area: #ececec; --shadow: 0 1px 2px rgba(0,0,0,.4), 0 6px 18px rgba(0,0,0,.35); color-scheme: dark; } }
:root[data-theme="dark"] {
  --bg: #111112; --dot: #26262a; --surface: #1a1a1c; --surface-2: #222225; --ink: #ededed; --muted: #9a9a9f; --line: #2c2c30;
  --accent: #7ea2ff; --accent-soft: #1f2a44; --accent-ink: #0d0d10; --ok: #3ccf87; --warn: #f2b53a; --bad: #ff6b70; --edge: #3e3e44;
  --k-page: #8098ff; --k-section: #3fc6c8; --k-action: #f3a24f; --k-permission: #ff7aa2; --k-table: #9fd068; --k-event: #ab8cff; --k-effect: #5db6f2;
  --k-area: #ececec; --shadow: 0 1px 2px rgba(0,0,0,.4), 0 6px 18px rgba(0,0,0,.35); color-scheme: dark; }
* { box-sizing: border-box; }
html, body { height: 100%; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 14px/1.45 var(--font); overflow: hidden; }
button { font: inherit; color: inherit; }
button:focus-visible, input:focus-visible, .node:focus-visible, .tree-row:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.app { height: 100%; display: grid; grid-template-rows: auto 1fr; padding-top: env(safe-area-inset-top, 0px); }
.topbar { display: flex; align-items: center; gap: 10px; padding: 8px max(12px, env(safe-area-inset-right, 0px)) 8px max(12px, env(safe-area-inset-left, 0px));
  background: var(--surface); border-bottom: 1px solid var(--line); min-width: 0; }
.site { display: grid; line-height: 1.15; min-width: 0; margin-right: 6px; }
.site b { font-size: 15px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 22ch; }
.site span { font: 500 11px var(--font); color: var(--muted); white-space: nowrap; }
.seg { display: flex; overflow-x: auto; max-width: 100%; scrollbar-width: none; background: var(--surface-2); border: 1px solid var(--line); border-radius: 999px; padding: 3px; gap: 2px; }
.seg button { border: 0; background: transparent; padding: 6px 12px; border-radius: 999px; cursor: pointer; color: var(--muted); white-space: nowrap; }
.seg button[aria-selected="true"] { background: var(--ink); color: var(--surface); font-weight: 600; }
.spacer { flex: 1; }
.search { width: 220px; max-width: 30vw; min-width: 0; border: 1px solid var(--line); background: var(--surface-2); border-radius: 999px; padding: 7px 14px; color: var(--ink); font: inherit; }
select.area { border: 1px solid var(--line); background: var(--surface-2); border-radius: 999px; padding: 7px 12px; color: var(--ink); font: inherit; }
.iconbtn { width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); cursor: pointer; display: grid; place-items: center; flex: none; }
.iconbtn[aria-pressed="true"] { background: var(--surface-2); color: var(--accent); }
.iconbtn svg { width: 18px; height: 18px; }
.overall { display: grid; gap: 4px; min-width: 120px; font-size: 12px; color: var(--muted); }
.bar { height: 6px; border-radius: 99px; background: var(--line); overflow: hidden; display: flex; }
.bar i { display: block; height: 100%; }
.work { position: relative; display: grid; grid-template-columns: 280px 1fr 340px; min-height: 0; }
.app.no-left .work { grid-template-columns: 0 1fr 340px; }
.app.no-right .work { grid-template-columns: 280px 1fr 0; }
.app.no-left.no-right .work { grid-template-columns: 0 1fr 0; }
.panel { background: var(--surface); min-height: 0; overflow: auto; }
.panel.left { border-right: 1px solid var(--line); padding: 12px 8px 24px 10px; }
.panel.right { border-left: 1px solid var(--line); padding: 16px 18px 28px; }
.app.no-left .panel.left, .app.no-right .panel.right { visibility: hidden; padding: 0; border: 0; }
.panel h3 { margin: 4px 6px 10px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }
.stage { position: relative; min-width: 0; min-height: 0; overflow: hidden; }
.canvas { position: absolute; inset: 0; cursor: grab; touch-action: none;
  background-color: var(--bg); background-image: radial-gradient(var(--dot) 1px, transparent 1.2px); background-size: 22px 22px; }
.canvas.grabbing { cursor: grabbing; }
.canvas svg { width: 100%; height: 100%; display: block; }
.scroll { position: absolute; inset: 0; overflow: auto; padding: 24px clamp(16px, 4vw, 48px) 48px; }
.zoombar { position: absolute; right: 14px; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); display: flex; align-items: center; gap: 2px; padding: 4px;
  background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow); }
.zoombar button { border: 0; background: transparent; min-width: 30px; height: 30px; border-radius: 8px; cursor: pointer; }
.zoombar button:hover { background: var(--surface-2); }
.zoombar .pct { font: 500 12px var(--font); color: var(--muted); min-width: 46px; text-align: center; }
.hintbar { position: absolute; left: 14px; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); font-size: 12px; color: var(--muted); background: var(--surface); border: 1px solid var(--line); border-radius: 999px; padding: 6px 12px; }
/* outline tree */
.tree { list-style: none; margin: 0; padding: 0; }
.tree .tree { padding-left: 14px; }
.tree-row { display: grid; grid-template-columns: 16px 1fr auto; align-items: center; gap: 6px; width: 100%; border: 0; background: transparent; text-align: left;
  padding: 6px 8px; border-radius: 8px; cursor: pointer; }
.tree-row:hover { background: var(--surface-2); }
.tree-row.sel { background: color-mix(in srgb, var(--accent) 12%, transparent); }
.tree-row .tw { width: 16px; height: 16px; display: grid; place-items: center; color: var(--muted); font-size: 10px; border: 0; background: transparent; cursor: pointer; padding: 0; }
.tree-row .nm { min-width: 0; display: grid; }
.tree-row .nm b { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tree-row .nm .mini { height: 3px; border-radius: 99px; background: var(--line); overflow: hidden; margin-top: 4px; }
.tree-row .nm .mini i { display: block; height: 100%; background: var(--ok); }
.tree-row .ct { font: 500 11px var(--font); color: var(--muted); }
.tree-row.area .nm b { font-weight: 700; }
/* SVG nodes: white cards, thin connectors, the accent only on the active path */
.edge { fill: none; stroke: var(--edge); stroke-width: 1.2; }
.edge.hot { stroke: var(--accent); stroke-width: 1.8; }
.port { fill: var(--surface); stroke: var(--edge); stroke-width: 1.2; }
.port.hot { stroke: var(--accent); }
.node { cursor: pointer; }
.node .p { fill: var(--surface); stroke: var(--line); stroke-width: 1; filter: drop-shadow(0 1px 1.5px rgba(20,20,20,.05)) drop-shadow(0 4px 10px rgba(20,20,20,.045)); }
.node:hover .p { stroke: var(--edge); }
.node.root .p { fill: var(--ink); stroke: var(--ink); }
.node.root .t { fill: var(--surface); }
.node.root .d { fill: color-mix(in srgb, var(--surface) 62%, var(--ink)); }
.node.planned .p { stroke: var(--edge); stroke-dasharray: 4 3; }
.node.problem .p { stroke: var(--bad); stroke-width: 1.6; stroke-dasharray: none; }
.node.sel .p { stroke: var(--accent); stroke-width: 1.6; stroke-dasharray: none; }
.node .t { font: 600 13px var(--font); fill: var(--ink); }
.node .d { font: 400 11px var(--font); fill: var(--muted); }
.node .dot { fill: var(--c); }
.node .ring-t { fill: none; stroke: var(--line); stroke-width: 2.5; }
.node.root .ring-t { stroke: color-mix(in srgb, var(--surface) 22%, var(--ink)); }
.node .ring { fill: none; stroke: var(--ok); stroke-width: 2.5; stroke-linecap: round; }
.node .tog { fill: var(--accent-soft); }
.node .togt { font: 600 13px var(--font); fill: var(--accent); text-anchor: middle; }
.node.root .tog { fill: color-mix(in srgb, var(--surface) 16%, var(--ink)); }
.node.root .togt { fill: var(--surface); }
.node .lock { fill: var(--muted); }
.pill text { font: 500 10.5px var(--font); text-anchor: middle; }
.pill.planned rect { fill: var(--surface-2); stroke: var(--line); } .pill.planned text { fill: var(--muted); }
.pill.building rect { fill: color-mix(in srgb, var(--warn) 14%, var(--surface)); } .pill.building text { fill: color-mix(in srgb, var(--warn) 78%, var(--ink)); }
.pill.built rect { fill: var(--accent-soft); } .pill.built text { fill: var(--accent); }
.pill.tested rect { fill: color-mix(in srgb, var(--ok) 13%, var(--surface)); } .pill.tested text { fill: color-mix(in srgb, var(--ok) 82%, var(--ink)); }
.dim { opacity: .22; }
.colhead { font: 600 11px var(--font); fill: var(--muted); letter-spacing: .06em; text-transform: uppercase; }
/* details */
.kind { display: inline-flex; align-items: center; gap: 6px; font: 500 11px var(--font); text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }
.kind i { width: 9px; height: 9px; border-radius: 50%; background: var(--c); display: inline-block; }
.right h2 { margin: 8px 0 6px; font-size: 20px; line-height: 1.2; text-wrap: balance; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 12px; }
.chip { font-size: 12px; border-radius: 999px; padding: 3px 10px; border: 1px solid var(--line); background: var(--surface-2); color: var(--muted); white-space: nowrap; }
.chip.s-planned { border-style: dashed; } .chip.s-building { color: var(--warn); border-color: currentColor; } .chip.s-built { color: var(--accent); border-color: currentColor; } .chip.s-tested { color: var(--ok); border-color: currentColor; }
.chip.mono { font-family: var(--mono); overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.story { display: grid; gap: 12px; margin-top: 8px; }
.story p { margin: 0; }
.story .k { display: block; font: 500 11px var(--font); text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin-bottom: 2px; }
.ref { border: 1px solid var(--line); background: var(--surface-2); border-radius: 999px; padding: 2px 9px; margin: 2px 4px 2px 0; cursor: pointer; font-size: 13px; }
.ref:hover { border-color: var(--accent); color: var(--accent); }
.warn { border: 1px solid var(--bad); color: var(--bad); border-radius: 12px; padding: 10px 12px; font-size: 13px; margin: 10px 0; }
.btn { border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 8px 14px; cursor: pointer; font-weight: 500; }
.btn.primary { background: var(--ink); color: var(--surface); border-color: var(--ink); }
.legend { display: grid; gap: 8px; font-size: 13px; margin: 12px 0; }
.legend span { display: flex; align-items: center; gap: 8px; color: var(--muted); }
.legend i { width: 9px; height: 9px; margin: 0 4px; border-radius: 50%; background: var(--c); }
.legend i.box { width: 17px; height: 12px; margin: 0; border-radius: 4px; background: var(--surface); }
.muted { color: var(--muted); }
/* plan + security pages */
.page { max-width: 980px; margin: 0 auto; display: grid; gap: 14px; }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 16px 18px; display: grid; gap: 10px; }
.card header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 6px 14px; }
.card h3 { margin: 0; font-size: 16px; }
.items { display: flex; flex-wrap: wrap; gap: 6px; }
.item { font-size: 13px; border-radius: 999px; padding: 4px 11px; cursor: pointer; border: 1px solid color-mix(in srgb, var(--c) 40%, var(--line)); background: color-mix(in srgb, var(--c) 8%, var(--surface)); }
.item.planned { border-style: dashed; }
.checks { display: grid; gap: 2px; }
.check { display: grid; grid-template-columns: 22px 1fr auto; gap: 10px; align-items: start; padding: 9px 4px; border-bottom: 1px solid var(--line); }
.check:last-child { border-bottom: 0; }
.check .ic { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; color: #fff; margin-top: 1px; }
.ic.pass { background: var(--ok); } .ic.fail { background: var(--bad); } .ic.todo { background: var(--muted); } .ic.acc { background: var(--warn); }
.check small { color: var(--muted); display: block; }
.score { display: flex; align-items: center; gap: 16px; }
.score svg { width: 74px; height: 74px; flex: none; }
.cert { border: 1.5px solid var(--ok); border-radius: 16px; padding: 16px 18px; display: grid; gap: 6px; }
.cert.none { border: 1.5px dashed var(--line); }
.mono { font-family: var(--mono); font-size: 12px; overflow-wrap: anywhere; }
/* brand studio */
.b-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.b-chosen { background: var(--accent); color: #fff; border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 600; }
.b-dirs { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; margin-top: 12px; }
.b-dir { border: 1px solid var(--line); border-radius: 14px; padding: 14px; font-size: 13px; display: grid; gap: 6px; align-content: start; }
.b-dir.on { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.b-dir-head { display: grid; gap: 2px; } .b-dir-head .muted { font-size: 12px; }
.b-dir p { margin: 0; } .b-dir ul { margin: 0; padding-left: 18px; }
.b-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.b-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
.b-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 14px; }
.b-field { display: grid; gap: 5px; font-size: 12px; color: var(--muted); }
.b-field label { font-weight: 500; }
.b-field input[type="text"], .b-field input[type="number"], .b-field select { width: 100%; border: 1px solid var(--line); background: var(--surface-2); color: var(--ink); border-radius: 10px; padding: 8px 10px; font: 13px/1.3 var(--font); }
.b-logo-card { border: 1px solid var(--line); border-radius: 14px; padding: 12px; display: grid; gap: 10px; background: var(--surface-2); }
.b-logo-box { height: 74px; border-radius: 10px; border: 1px dashed var(--line); display: grid; place-items: center; padding: 10px; overflow: hidden; }
.b-logo-box.light { background: #ffffff; color: #141414; }
.b-logo-box.dark { background: #141416; color: #ededed; }
.b-logo-box img { max-height: 48px; max-width: 100%; object-fit: contain; display: block; }
.b-logo-row { display: flex; gap: 6px; align-items: center; }
.b-logo-row input[type="text"] { flex: 1; min-width: 0; border: 1px solid var(--line); background: var(--surface); color: var(--ink); border-radius: 8px; padding: 6px 8px; font: 12px var(--mono); }
.b-upload { position: relative; overflow: hidden; border: 1px solid var(--line); background: var(--surface); border-radius: 8px; padding: 6px 10px; font-size: 12px; cursor: pointer; white-space: nowrap; font-weight: 500; }
.b-upload input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.b-swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(152px, 1fr)); gap: 8px; }
.b-swatch { display: grid; grid-template-columns: 30px 1fr; align-items: center; gap: 8px; border: 1px solid var(--line); border-radius: 10px; padding: 7px 9px; background: var(--surface-2); }
.b-swatch input[type="color"] { width: 30px; height: 30px; border: 1px solid var(--line); border-radius: 7px; padding: 0; background: none; cursor: pointer; }
.b-swatch .b-sw-meta { min-width: 0; display: grid; gap: 2px; }
.b-swatch .b-sw-meta span { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.b-swatch .b-sw-meta input[type="text"] { border: 0; background: transparent; color: var(--ink); font: 500 12px var(--mono); padding: 0; width: 100%; }
.b-type-table { display: grid; gap: 10px; }
.b-type-row { border: 1px solid var(--line); border-radius: 12px; padding: 12px; display: grid; gap: 10px; background: var(--surface-2); }
.b-type-controls { display: grid; grid-template-columns: 132px repeat(6, minmax(66px, 1fr)); gap: 8px; align-items: end; }
.m-inc { border: 1px solid var(--line); border-radius: 14px; padding: 14px 16px; display: grid; gap: 8px; background: var(--surface-2); }
.m-inc.open { border-left: 4px solid var(--bad); }
.m-inc.fixed { border-left: 4px solid var(--ok); opacity: .85; }
.m-sentence { font-size: 14.5px; font-weight: 500; line-height: 1.45; margin: 0; }
.m-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12px; color: var(--muted); }
.ed-box { border: 1px solid var(--line); border-radius: 12px; padding: 12px; background: var(--surface-2); display: grid; gap: 8px; margin-top: 12px; }
.ed-box textarea { width: 100%; border: 1px solid var(--line); background: var(--surface); color: var(--ink); border-radius: 8px; padding: 7px 9px; font: 13px/1.4 var(--font); resize: vertical; }
.b-type-sample { border-top: 1px solid var(--line); padding-top: 10px; color: var(--ink); overflow-wrap: anywhere; }
.b-preview { border-radius: 16px; border: 1px solid var(--pv-border); background: var(--pv-bg); color: var(--pv-text); padding: 20px; display: grid; gap: 16px; }
.b-pv-nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: var(--pv-bw) solid var(--pv-border); }
.b-pv-nav-brand { display: flex; align-items: center; gap: 10px; font-weight: 700; }
.b-pv-nav-brand img { height: 26px; width: auto; object-fit: contain; }
.b-pv-card { background: var(--pv-surface); border: var(--pv-bw) solid var(--pv-border); border-radius: var(--pv-rlg); padding: 16px; display: grid; gap: 10px; }
.b-pv-btn { border: 0; border-radius: var(--pv-rmd); padding: 9px 15px; font-weight: 600; cursor: default; }
.b-pv-input { border: var(--pv-bw) solid var(--pv-border); background: var(--pv-bg); color: var(--pv-text); border-radius: var(--pv-rsm); padding: 8px 10px; outline: 2px solid var(--pv-focus); outline-offset: 2px; max-width: 260px; font: inherit; }
.b-pv-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.b-pv-pill { border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 600; color: #fff; }
.b-mini-dots { display: inline-flex; align-items: center; gap: 4px; vertical-align: middle; margin-right: 6px; }
.b-mini-dots i { width: 12px; height: 12px; border-radius: 50%; border: 1px solid var(--line); display: inline-block; }
.b-toast { position: fixed; right: 18px; bottom: 18px; background: var(--ink); color: var(--surface); padding: 9px 14px; border-radius: 999px; font-size: 13px; box-shadow: var(--shadow); z-index: 30; }
@media (max-width: 780px) { .b-type-controls { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 1480px) { .seg button { padding: 6px 10px; } .search { width: 150px; } select.area { max-width: 130px; } }
@media (max-width: 1240px) { .overall { display: none; } }
@media (max-width: 900px) {
  .work, .app.no-left .work, .app.no-right .work, .app.no-left.no-right .work { grid-template-columns: 1fr; }
  .panel.left, .panel.right { position: absolute; top: 0; bottom: 0; z-index: 5; width: min(340px, 88vw); box-shadow: var(--shadow); }
  .panel.left { left: 0; } .panel.right { right: 0; }
  .site span, .overall { display: none; }
  .search { width: 120px; }
  .hintbar { display: none; }
}
@media (max-width: 600px) { .seg button { padding: 6px 9px; } select.area { display: none; } }
@media (prefers-reduced-motion: no-preference) { .tree-row, .seg button, .ref, .item { transition: background-color .15s, border-color .15s, color .15s; } }
`;

// Runs in the browser. Embedded via Function.prototype.toString, so it must be self-contained.
function clientApp(BP) {
  const PH = BP.phases || ["Plan", "Foundation", "Auth and roles", "Admin shell", "Core features", "Payments", "Website content", "Customer side", "Launch check", "Add-ons"];
  const KIND = { page: ["Page", "var(--k-page)"], section: ["Section", "var(--k-section)"], action: ["Action", "var(--k-action)"], permission: ["Permission", "var(--k-permission)"],
    table: ["Data table", "var(--k-table)"], event: ["Event", "var(--k-event)"], email: ["Email", "var(--k-effect)"], job: ["Background job", "var(--k-effect)"], service: ["Outside service", "var(--k-effect)"],
    area: ["Area", "var(--k-area)"], root: ["Site", "var(--k-area)"], group: ["Group", "var(--k-area)"] };
  const LAYER = { page: 0, section: 1, action: 2, permission: 3, table: 4, event: 5, email: 6, job: 6, service: 6 };
  const ACCESS = { public: "Anyone", user: "Signed-in customers", staff: "Staff with permission", system: "The system (no person)" };
  const AREA = { storefront: "Storefront", account: "Customer account", admin: "Admin panel", system: "Data and automations" };
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const byId = new Map(BP.nodes.map((n) => [n.id, n]));
  const out = new Map(), inn = new Map();
  BP.nodes.forEach((n) => { out.set(n.id, []); inn.set(n.id, []); });
  BP.links.forEach((l) => { if (out.has(l.from) && inn.has(l.to)) { out.get(l.from).push(l); inn.get(l.to).push(l); } });
  const outs = (id, t) => out.get(id).filter((l) => l.type === t).map((l) => byId.get(l.to));
  const ins = (id, t) => inn.get(id).filter((l) => l.type === t).map((l) => byId.get(l.from));
  const problems = new Set(BP.problems || []);
  const done = (n) => n.status === "built" || n.status === "tested";
  const store = { get(k, d) { try { const v = localStorage.getItem("nomsmin:" + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem("nomsmin:" + k, JSON.stringify(v)); } catch {} } };
  const narrow = () => window.matchMedia("(max-width: 900px)").matches;
  const state = { view: "map", area: "all", q: "", sel: null, collapsed: new Set(store.get("collapsed", [])), cams: {}, fitted: {}, touched: {},
    brandTheme: "light", previewTheme: "light", incFilter: "all", editingNode: false, addingNode: false,
    left: store.get("left", null) ?? !narrow(), right: store.get("right", null) ?? !narrow() };
  const brandKey = "brand:" + (BP.site || "site");
  const incKey = "incidents:" + (BP.site || "site");
  const clone = (x) => JSON.parse(JSON.stringify(x));
  let brandState = store.get(brandKey, null) || clone(BP.brand);
  let incState = store.get(incKey, null) || clone(BP.incidents || []);
  const saveBrand = () => store.set(brandKey, brandState);
  const saveInc = () => store.set(incKey, incState);
  const BRAND_PRESETS = {
    "warm-craft": { label: "Warm Craft", fonts: {display: "Bricolage Grotesque", body: "Inter", mono: "DM Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#e8460f", accent: "#0a0a0a", focus: "#e8460f"}, dark: {background: "#0a0a0a", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#ff6a2b", accent: "#f4f4f0", focus: "#ff6a2b"}, shape: {radiusSm: "12px", radiusMd: "999px", radiusLg: "28px", borderWidth: "1px", spaceBase: "4px"} },
    "swiss-saas": { label: "Swiss SaaS", fonts: {display: "Plus Jakarta Sans", body: "Inter", mono: "JetBrains Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#2140e8", accent: "#0a0a0a", focus: "#2140e8"}, dark: {background: "#000000", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#6b80ff", accent: "#f4f4f0", focus: "#6b80ff"}, shape: {radiusSm: "8px", radiusMd: "10px", radiusLg: "16px", borderWidth: "1px", spaceBase: "4px"} },
    "editorial": { label: "Editorial Luxury", fonts: {display: "Playfair Display", body: "DM Sans", mono: "DM Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#0a0a0a", accent: "#e5321b", focus: "#0a0a0a"}, dark: {background: "#000000", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#f4f4f0", accent: "#ff5c47", focus: "#f4f4f0"}, shape: {radiusSm: "2px", radiusMd: "2px", radiusLg: "4px", borderWidth: "1px", spaceBase: "4px"} },
    "clinical": { label: "Clinical Trust", fonts: {display: "Outfit", body: "Inter", mono: "DM Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#0e7490", accent: "#15803d", focus: "#0e7490"}, dark: {background: "#0a0a0a", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#22d3ee", accent: "#4ade80", focus: "#22d3ee"}, shape: {radiusSm: "8px", radiusMd: "12px", radiusLg: "20px", borderWidth: "1px", spaceBase: "4px"} },
    "minimal": { label: "Minimal Studio", fonts: {display: "Space Grotesk", body: "Inter", mono: "Fira Code"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#0a0a0a", accent: "#2563eb", focus: "#2563eb"}, dark: {background: "#000000", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#f4f4f0", accent: "#60a5fa", focus: "#60a5fa"}, shape: {radiusSm: "4px", radiusMd: "6px", radiusLg: "10px", borderWidth: "1px", spaceBase: "4px"} },
    "bold-retail": { label: "Bold Retail", fonts: {display: "Sora", body: "Manrope", mono: "DM Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#d61f26", accent: "#0a0a0a", focus: "#d61f26"}, dark: {background: "#0a0a0a", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#ff4d55", accent: "#f4f4f0", focus: "#ff4d55"}, shape: {radiusSm: "6px", radiusMd: "10px", radiusLg: "14px", borderWidth: "1px", spaceBase: "4px"} },
    "dark-performance": { label: "Dark Performance", fonts: {display: "Oswald", body: "Inter", mono: "JetBrains Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#0a0a0a", accent: "#65a30d", focus: "#0a0a0a"}, dark: {background: "#0a0a0a", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#c6f432", accent: "#c6f432", focus: "#c6f432"}, shape: {radiusSm: "2px", radiusMd: "2px", radiusLg: "4px", borderWidth: "1px", spaceBase: "4px"} },
  };
  function hexToHsl(hex) {
    const h = fullHex(hex).slice(1);
    const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let hh = 0, s = 0, l = (max + min) / 2;
    if (d) { s = l > 0.5 ? d / (2 - max - min) : d / (max + min); hh = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? ((b - r) / d + 2) : ((r - g) / d + 4); hh *= 60; }
    return [hh, s * 100, l * 100];
  }
  function hslToHex(h, s, l) {
    s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l);
    const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, "0");
    return "#" + f(0) + f(8) + f(4);
  }
  function snapContrast(fgHex, bgHex, minRatio) {
    if (!HEX_RE.test(fgHex || "") || !HEX_RE.test(bgHex || "")) return fgHex;
    if (cr(fgHex, bgHex) >= minRatio) return fgHex;
    const [h, s, l0] = hexToHsl(fgHex);
    const bgDark = lum(bgHex) < 0.25;
    for (let step = 2; step <= 96; step += 2) {
      const candL = bgDark ? Math.min(96, l0 + step) : Math.max(4, l0 - step);
      const cand = hslToHex(h, Math.min(s, bgDark ? 85 : s), candL);
      if (cr(cand, bgHex) >= minRatio) return cand;
    }
    return bgDark ? "#f5f5f5" : "#111111";
  }
  function generateDarkFromLight(b) {
    const [bh, bs] = hexToHsl(b.colors.background);
    const [ph, ps, pl] = hexToHsl(b.colors.primary);
    const [ah, as, al] = hexToHsl(b.colors.accent);
    const tintS = Math.min(bs, 16);
    b.dark.background = hslToHex(bh, tintS, 7);
    b.dark.surface = hslToHex(bh, tintS, 11);
    b.dark.surface2 = hslToHex(bh, tintS, 15);
    b.dark.border = hslToHex(bh, tintS, 21);
    b.dark.text = hslToHex(bh, Math.min(tintS, 10), 93);
    b.dark.muted = hslToHex(bh, Math.min(tintS, 10), 66);
    b.dark.primary = snapContrast(hslToHex(ph, Math.min(ps, 82), Math.max(pl, 62)), b.dark.background, 4.5);
    b.dark.accent = snapContrast(hslToHex(ah, Math.min(as, 82), Math.max(al, 62)), b.dark.background, 3.5);
    b.dark.focus = b.dark.primary;
    saveBrand();
  }
  function autoFixContrast(b) {
    for (const pal of [b.colors, b.dark]) {
      pal.text = snapContrast(pal.text, pal.background, 4.5);
      pal.muted = snapContrast(pal.muted, pal.background, 4.5);
      pal.text = snapContrast(pal.text, pal.surface, 4.5);
      pal.muted = snapContrast(pal.muted, pal.surface, 4.5);
      pal.primary = snapContrast(pal.primary, pal.background, 3.1);
      pal.accent = snapContrast(pal.accent, pal.background, 3.1);
      pal.focus = snapContrast(pal.focus || pal.primary, pal.background, 3.1);
    }
    saveBrand();
  }
  const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  const fullHex = (h) => { if (!HEX_RE.test(h || "")) return "#000000"; let s = h.slice(1); if (s.length === 3) s = s.split("").map((c) => c + c).join(""); return "#" + s.toLowerCase(); };
  const lum = (hex) => { let h = fullHex(hex).slice(1); const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const onCol = (hex) => (HEX_RE.test(hex || "") ? (cr("#ffffff", hex) >= cr("#111111", hex) ? "#ffffff" : "#111111") : "#ffffff");
  const safeImg = (u) => { const s = String(u || "").trim(); if (!s) return ""; if (/^(data:image\/(png|jpeg|jpg|webp|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,|https?:\/\/|\/|\.\.?\/)/i.test(s)) return s; return ""; };
  const FONT_PRESETS = {
    display: ["Inter", "Fraunces", "Plus Jakarta Sans", "DM Sans", "Space Grotesk", "Playfair Display", "Outfit", "Sora", "Manrope", "Merriweather", "Hind Siliguri", "Noto Sans Bengali", "Anek Bangla"],
    body: ["Inter", "DM Sans", "Plus Jakarta Sans", "Manrope", "Outfit", "Work Sans", "Source Sans 3", "Hind Siliguri", "Noto Sans Bengali", "Anek Bangla"],
    mono: ["DM Mono", "JetBrains Mono", "Fira Code", "IBM Plex Mono", "Source Code Pro"],
  };
  const TYPE_SAMPLES = {
    h1: "Build the whole system, not just the homepage.",
    h2: "Orders, roles, and payments working together",
    h3: "Everything checked on the server before launch",
    body1: "Lead copy introducing a feature, product story, or key takeaway with clear breathing room.",
    body2: "Secondary interface text used in cards, summaries, table helpers, and onboarding guidance.",
    paragraph: "Standard body paragraph for product descriptions, help articles, policies, and customer emails. Easy to read at any viewport width.",
    caption: "LAST UPDATED 2 MINS AGO · WCAG 2.2 AA VERIFIED",
  };
  const loadedFonts = new Set(["Inter", "DM Mono"]);
  function ensureFont(name) {
    const clean = String(name || "").trim();
    if (!clean || loadedFonts.has(clean) || !/^[A-Za-z0-9 _-]+$/.test(clean)) return;
    loadedFonts.add(clean);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(clean).replace(/%20/g, "+") + ":wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
  }
  function toast(msg) {
    const old = $(".b-toast"); if (old) old.remove();
    const el = document.createElement("div"); el.className = "b-toast"; el.textContent = msg; document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }
  function buildThemeCss(b) {
    const c = b.colors, d = b.dark, st = b.status, sh = b.shape, f = b.fonts, ty = b.typography;
    const basePx = parseFloat(sh.spaceBase) || 4;
    const preset = (b.motion && b.motion.preset) || "crisp";
    const level = (b.motion && b.motion.level) || BP.track || "advanced";
    const dur = preset === "smooth" ? ["120ms", "180ms", "240ms", "340ms", "440ms"] : preset === "reduced" ? ["0.01ms", "0.01ms", "120ms", "150ms", "180ms"] : ["100ms", "150ms", "200ms", "300ms", "400ms"];
    const mv = preset === "smooth" ? { enter: "480ms", distance: "8px", blur: "6px", stagger: "60ms", press: "0.97" } : preset === "reduced" ? { enter: "150ms", distance: "0px", blur: "0px", stagger: "0ms", press: "1" } : { enter: "400ms", distance: "8px", blur: "4px", stagger: "40ms", press: "0.97" };
    const fv = (role) => role === "display" ? "var(--font-display)" : role === "mono" ? "var(--font-mono)" : "var(--font-body)";
    return [
      `/* Generated by Nomsmin Brand Studio (${b.name || BP.site}) */`, "",
      ":root {",
      `  --bg: ${c.background};`, `  --surface: ${c.surface};`, `  --surface-2: ${c.surface2};`,
      `  --text: ${c.text};`, `  --text-muted: ${c.muted};`, `  --border: ${c.border};`,
      `  --primary: ${c.primary};`, `  --primary-contrast: ${onCol(c.primary)};`,
      `  --accent: ${c.accent};`, `  --accent-contrast: ${onCol(c.accent)};`, `  --focus: ${c.focus || c.primary};`, "",
      `  --success: ${st.success};`, `  --warning: ${st.warning};`, `  --danger: ${st.danger};`, `  --info: ${st.info};`, "",
      `  --font-display: "${f.display}", system-ui, sans-serif;`,
      `  --font-body: "${f.body}", system-ui, sans-serif;`,
      `  --font-mono: "${f.mono}", ui-monospace, SFMono-Regular, Menlo, monospace;`, "",
      ...Object.entries(ty).flatMap(([k, t]) => {
        const toRem = (v) => { const m = String(v || "").trim().match(/^(-?[\d.]+)(rem|px)$/); return m ? (m[2] === "px" ? Number(m[1]) / 16 : Number(m[1])) : null; };
        const a = toRem(t.minSize), z = toRem(t.size);
        const sz = !t.minSize || t.minSize === t.size ? t.size : (a === null || z === null || z <= a) ? `clamp(${t.minSize}, calc(${t.minSize} + 0.8vw), ${t.size})` : `clamp(${t.minSize}, calc(${+a.toFixed(4)}rem + ${+((z - a) / 67.5).toFixed(5)} * (100vw - 22.5rem)), ${t.size})`;
        return [
          `  --type-${k}-font: ${fv(t.font)};`, `  --type-${k}-size: ${sz};`, `  --type-${k}-weight: ${t.weight};`,
          `  --type-${k}-leading: ${t.lineHeight};`, `  --type-${k}-tracking: ${t.letterSpacing};`,
        ];
      }), "",
      `  --radius-sm: ${sh.radiusSm};`, `  --radius-md: ${sh.radiusMd};`, `  --radius-lg: ${sh.radiusLg};`, `  --radius-full: 9999px;`, `  --border-width: ${sh.borderWidth};`,
      ...[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => `  --space-${n}: ${n * basePx}px;`), "",
      `  /* Motion tokens (level: ${level}, feel: ${preset}; see references/motion.md) */`,
      `  --duration-instant: ${dur[0]};`, `  --duration-fast: ${dur[1]};`, `  --duration-normal: ${dur[2]};`, `  --duration-slow: ${dur[3]};`, `  --duration-sheet: ${dur[4]};`, `  --duration-enter: ${mv.enter};`,
      "  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);", "  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);", "  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);",
      `  --enter-distance: ${mv.distance};`, `  --enter-blur: ${mv.blur};`, `  --stagger: ${mv.stagger};`, `  --press-scale: ${mv.press};`, "}", "",
      '@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {',
      `  --bg: ${d.background}; --surface: ${d.surface}; --surface-2: ${d.surface2}; --text: ${d.text}; --text-muted: ${d.muted}; --border: ${d.border};`,
      `  --primary: ${d.primary}; --primary-contrast: ${onCol(d.primary)}; --accent: ${d.accent}; --accent-contrast: ${onCol(d.accent)}; --focus: ${d.focus || d.primary}; color-scheme: dark;`,
      "} }", "",
      '[data-theme="dark"] {',
      `  --bg: ${d.background}; --surface: ${d.surface}; --surface-2: ${d.surface2}; --text: ${d.text}; --text-muted: ${d.muted}; --border: ${d.border};`,
      `  --primary: ${d.primary}; --primary-contrast: ${onCol(d.primary)}; --accent: ${d.accent}; --accent-contrast: ${onCol(d.accent)}; --focus: ${d.focus || d.primary}; color-scheme: dark;`,
      "}", "",
      "@theme inline {",
      "  --color-bg: var(--bg); --color-surface: var(--surface); --color-surface-2: var(--surface-2); --color-text: var(--text); --color-text-muted: var(--text-muted); --color-border: var(--border);",
      "  --color-primary: var(--primary); --color-primary-contrast: var(--primary-contrast); --color-accent: var(--accent); --color-accent-contrast: var(--accent-contrast); --color-focus: var(--focus);",
      "  --color-success: var(--success); --color-warning: var(--warning); --color-danger: var(--danger); --color-info: var(--info);",
      "  --font-display: var(--font-display); --font-sans: var(--font-body); --font-mono: var(--font-mono);",
      "  --radius-sm: var(--radius-sm); --radius-md: var(--radius-md); --radius-lg: var(--radius-lg);", "}", "",
      ...Object.keys(ty).map((k) => `.type-${k} { font-family: var(--type-${k}-font); font-size: var(--type-${k}-size); font-weight: var(--type-${k}-weight); line-height: var(--type-${k}-leading); letter-spacing: var(--type-${k}-tracking); }`),
      "", '@media (prefers-reduced-motion: reduce) { :root { --enter-distance: 0px; --enter-blur: 0px; --stagger: 0ms; --press-scale: 1; --duration-slow: 150ms; --duration-sheet: 200ms; } *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; } }', "",
    ].join("\n");
  }
  function buildUpdatedBlueprintJson() {
    const outObj = { nomsmin_blueprint: 1, site: brandState.name || BP.site, track: BP.track || "advanced", updated: new Date().toISOString().slice(0, 10) };
    if (BP.description) outObj.description = BP.description;
    outObj.brand = brandState;
    outObj.nodes = BP.nodes;
    outObj.links = BP.links.map((l) => [l.from, l.type, l.to]);
    return JSON.stringify(outObj, null, 2) + "\n";
  }
  function downloadText(filename, text, mime) {
    const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast("Copied " + label)).catch(() => toast("Clipboard blocked — use Download"));
    else toast("Clipboard unavailable — use Download");
  }
  const firstVisit = store.get("collapsed", null) === null;

  // ---------- header ----------
  const counts = { tested: 0, built: 0, building: 0, planned: 0 };
  BP.nodes.forEach((n) => { counts[n.status] = (counts[n.status] || 0) + 1; });
  const SC = { tested: "var(--ok)", built: "var(--accent)", building: "var(--warn)", planned: "var(--line)" };
  const total = BP.nodes.length || 1;
  $("#overall").innerHTML = `<div class="bar">${["tested", "built", "building", "planned"].map((s) => `<i style="width:${(counts[s] / total) * 100}%;background:${SC[s]}"></i>`).join("")}</div><span>${Math.round(((counts.tested + counts.built) / total) * 100)}% built · ${counts.tested} tested</span>`;

  // ---------- tree (shared by outline and mind map) ----------
  function matches(n) { return !state.q || (n.label + " " + (n.route || "") + " " + n.id + " " + (n.about || "")).toLowerCase().includes(state.q); }
  function buildTree() {
    const pages = BP.nodes.filter((n) => n.type === "page");
    const kids = new Map();
    pages.forEach((p) => { const k = p.parent && byId.has(p.parent) ? p.parent : "__area_" + p.area; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(p); });
    kids.forEach((a) => a.sort((x, y) => (x.route || "").localeCompare(y.route || "")));
    const seen = new Set();
    const leaf = (n) => ({ id: n.id, n, kind: n.type, label: n.label, children: [] });
    function pageNode(p) {
      const node = leaf(p);
      outs(p.id, "shows").forEach((s) => { const sn = leaf(s); outs(s.id, "calls").forEach((a) => { if (!seen.has(sn.id + a.id)) { seen.add(sn.id + a.id); sn.children.push(leaf(a)); } }); node.children.push(sn); });
      outs(p.id, "calls").forEach((a) => node.children.push(leaf(a)));
      (kids.get(p.id) || []).forEach((c) => node.children.push(pageNode(c)));
      return node;
    }
    const areas = ["storefront", "account", "admin"].filter((a) => pages.some((p) => p.area === a)).map((a) => ({ id: "__area_" + a, kind: "area", label: AREA[a], area: a, children: (kids.get("__area_" + a) || []).map(pageNode) }));
    const tables = BP.nodes.filter((n) => n.type === "table").map(leaf);
    const events = BP.nodes.filter((n) => n.type === "event").map((e) => { const en = leaf(e); outs(e.id, "triggers").forEach((t) => en.children.push(leaf(t))); return en; });
    const sys = { id: "__area_system", kind: "area", label: AREA.system, area: "system", children: [
      { id: "__grp_data", kind: "group", label: "Data", children: tables }, { id: "__grp_events", kind: "group", label: "Events and follow-ups", children: events }].filter((g) => g.children.length) };
    const all = [...areas, ...(sys.children.length ? [sys] : [])];
    return { id: "__root", kind: "root", label: BP.site, children: state.area === "all" ? all : all.filter((a) => a.area === state.area) };
  }
  // progress over real nodes in a subtree
  function stats(t) {
    let d = 0, n = 0;
    (function walk(x) { if (x.n) { n++; if (done(x.n)) d++; } x.children.forEach(walk); })(t);
    return { d, n };
  }
  function anyMatch(t) { return (t.n ? matches(t.n) : !state.q) || t.children.some(anyMatch); }

  // first visit: fold everything below the top pages, like a mind-map app opening a big map
  if (firstVisit) { (function fold(t, d) { if (d >= 2 && t.children.length) state.collapsed.add(t.id); t.children.forEach((c) => fold(c, d + 1)); })(buildTree(), 0); }

  // ---------- outline (left panel) ----------
  function renderOutline() {
    const root = buildTree();
    const row = (t, depth) => {
      if (t.kind === "section" || t.kind === "action" || t.kind === "email" || t.kind === "job" || t.kind === "service") return "";
      if (state.q && !anyMatch(t)) return "";
      const s = stats(t), branch = t.children.some((c) => c.kind === "page" || c.kind === "area" || c.kind === "group" || c.kind === "table" || c.kind === "event");
      const open = !state.collapsed.has(t.id);
      const pct = s.n ? Math.round((s.d / s.n) * 100) : 0;
      const kidsHtml = branch && open ? `<ul class="tree">${t.children.map((c) => row(c, depth + 1)).join("")}</ul>` : "";
      return `<li><div class="tree-row ${t.kind}${state.sel === t.id ? " sel" : ""}" role="button" tabindex="0" data-sel="${esc(t.id)}">
        ${branch ? `<button class="tw" data-tog="${esc(t.id)}" aria-label="${open ? "Collapse" : "Expand"}">${open ? "▾" : "▸"}</button>` : `<span class="tw">·</span>`}
        <span class="nm"><b>${esc(t.label)}</b>${s.n ? `<span class="mini"><i style="width:${pct}%"></i></span>` : ""}</span>
        <span class="ct">${s.n ? `${s.d}/${s.n}` : ""}</span></div>${kidsHtml}</li>`;
    };
    $("#outline").innerHTML = `<h3>Outline</h3><ul class="tree">${root.children.map((c) => row(c, 0)).join("")}</ul>`;
  }

  // ---------- canvas engine ----------
  function cam() { return state.cams[state.view] || (state.cams[state.view] = { x: 40, y: 40, k: 1 }); }
  function applyCam() { const c = cam(); const g = $("#cam"); if (g) g.setAttribute("transform", `translate(${c.x},${c.y}) scale(${c.k})`); const p = $("#pct"); if (p) p.textContent = Math.round(c.k * 100) + "%"; }
  function fit(w, h) {
    const el = $("#canvas"); if (!el) return; const r = el.getBoundingClientRect(); let L = 0, R = r.width;
    document.querySelectorAll(".panel").forEach((p) => { const cs = getComputedStyle(p); if (cs.position !== "absolute" || cs.visibility === "hidden" || !p.offsetWidth) return;
      const pr = p.getBoundingClientRect(); if (pr.right <= r.left || pr.left >= r.right) return; if (pr.left - r.left < r.width / 2) L = Math.max(L, pr.right - r.left); else R = Math.min(R, pr.left - r.left); });
    const vw = Math.max(R - L, 160), vh = r.height, c = cam(), pad = 32;
    c.k = Math.max(0.2, Math.min(1.1, (vw - pad * 2) / Math.max(w, 1), (vh - pad * 2) / Math.max(h, 1)));
    c.x = L + Math.max(pad, (vw - w * c.k) / 2); c.y = Math.max(pad, (vh - h * c.k) / 2); applyCam();
  }
  const refit = () => { if ((state.view === "map" || state.view === "flow") && !state.touched[state.view]) fit(layoutSize.w, layoutSize.h); };
  const ro = window.ResizeObserver ? new ResizeObserver(refit) : null;
  function zoomBy(f, cx, cy) {
    state.touched[state.view] = true; const el = $("#canvas"); const c = cam(); const r = el.getBoundingClientRect();
    const mx = cx ?? r.width / 2, my = cy ?? r.height / 2; const k = Math.max(0.2, Math.min(2.5, c.k * f)); const ff = k / c.k;
    c.x = mx - (mx - c.x) * ff; c.y = my - (my - c.y) * ff; c.k = k; applyCam();
  }
  function centerOn(x, y) { const el = $("#canvas"); if (!el) return; const c = cam(); c.x = el.clientWidth / 2 - x * c.k; c.y = el.clientHeight / 2 - y * c.k; applyCam(); }
  let layoutSize = { w: 0, h: 0 }, positions = new Map();
  function mountCanvas(inner, size) {
    layoutSize = size;
    $("#stage").innerHTML = `<div class="canvas" id="canvas"><svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Blueprint map"><g id="cam">${inner}</g></svg></div>
      <div class="hintbar">Drag to move · scroll to zoom · click to see details</div>
      <div class="zoombar"><button data-z="out" aria-label="Zoom out">−</button><span class="pct" id="pct">100%</span><button data-z="in" aria-label="Zoom in">+</button><button data-z="fit" aria-label="Fit to screen" title="Fit to screen">⤢</button></div>`;
    if (!state.fitted[state.view]) { state.fitted[state.view] = true; requestAnimationFrame(() => fit(size.w, size.h)); } else applyCam();
    if (ro) { ro.disconnect(); ro.observe($("#canvas")); }
  }

  // ---------- mind map ----------
  const PH_ = 50, ROW = 64, GAP = 72;
  const STATUS = { planned: "Planned", building: "Building", built: "Built", tested: "Tested" };
  const mctx = document.createElement("canvas").getContext("2d");
  const fam = () => getComputedStyle(document.documentElement).getPropertyValue("--font").trim() || "system-ui, sans-serif";
  const mw = (str, f) => { mctx.font = f + " " + fam(); return mctx.measureText(str).width; };
  const clip = (str, f, max) => { if (mw(str, f) <= max) return str; let t = str; while (t.length > 1 && mw(t + "…", f) > max) t = t.slice(0, -1); return t + "…"; };
  const detailOf = (t) => { const s = stats(t); if (t.children.length && s.n) return `${s.d} of ${s.n} built`; const n = t.n; if (!n) return (KIND[t.kind] || KIND.group)[0];
    return (KIND[n.type] || KIND.group)[0] + (n.route ? " · " + n.route : ""); };
  const pillW = (n) => (n && STATUS[n.status] ? Math.ceil(mw(STATUS[n.status], "500 10.5px") + 16) : 0);
  const tw = (t) => { const L = Math.max(mw(t.label, "600 13px"), mw(t.detail, "400 11px"));
    const right = t.children.length ? 32 : pillW(t.n) + (t.n && outs(t.n.id, "requires").length ? 16 : 0);
    return Math.ceil(32 + L + 18 + right + 10); };
  function renderMap() {
    const root = buildTree();
    let y = 0; const depthW = [];
    (function measure(t, d) { t.label = t.label.length > 32 ? t.label.slice(0, 31) + "…" : t.label; t.detail = clip(detailOf(t), "400 11px", 230); t.w = tw(t); depthW[d] = Math.max(depthW[d] || 0, t.w); if (!state.collapsed.has(t.id)) t.children.forEach((c) => measure(c, d + 1)); })(root, 0);
    const colX = [0]; for (let d = 1; d < depthW.length + 1; d++) colX[d] = colX[d - 1] + depthW[d - 1] + GAP;
    (function place(t, d) { t.x = colX[d]; const open = !state.collapsed.has(t.id) && t.children.length;
      if (open) { t.children.forEach((c) => place(c, d + 1)); t.y = (t.children[0].y + t.children[t.children.length - 1].y) / 2; } else { t.y = y; y += ROW; } })(root, 0);
    positions = new Map();
    const sel = state.sel; const hot = new Set();
    let edges = "", nodes = "", ports = "";
    (function find(t, path) { if (t.id === sel) { path.forEach((p) => hot.add(p)); (function sub(x) { hot.add(x.id); if (!state.collapsed.has(x.id)) x.children.forEach(sub); })(t); } t.children.forEach((c) => find(c, [...path, t.id])); })(root, []);
    (function draw(t) {
      positions.set(t.id, { x: t.x + t.w / 2, y: t.y + PH_ / 2 });
      const open = !state.collapsed.has(t.id);
      if (open) t.children.forEach((c) => {
        const x1 = t.x + t.w, y1 = t.y + PH_ / 2, x2 = c.x, y2 = c.y + PH_ / 2, dx = (x2 - x1) * 0.5;
        const isHot = sel && hot.has(c.id) && hot.has(t.id);
        edges += `<path class="edge${isHot ? " hot" : ""}${sel && !isHot ? " dim" : ""}" d="M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}"/>`;
        ports += `<circle class="port${isHot ? " hot" : ""}${sel && !isHot ? " dim" : ""}" cx="${x2}" cy="${y2}" r="2.8"/>`;
        draw(c);
      });
      if (open && t.children.length) { const isHot = sel && hot.has(t.id); ports += `<circle class="port${isHot ? " hot" : ""}${sel && !isHot ? " dim" : ""}" cx="${t.x + t.w}" cy="${t.y + PH_ / 2}" r="2.8"/>`; }
      const n = t.n, k = KIND[t.kind] || KIND.group, s = stats(t);
      const dim = (sel && !hot.has(t.id)) || (state.q && !anyMatch(t));
      const cls = ["node", t.kind, n ? n.status : "", n && problems.has(n.id) ? "problem" : "", sel === t.id ? "sel" : "", dim ? "dim" : ""].join(" ");
      const label = t.label;
      let lead = "";
      if (t.children.length && s.n) { const r = 7, C = 2 * Math.PI * r, f = s.d / s.n; lead = `<circle class="ring-t" cx="17" cy="${PH_ / 2}" r="${r}"/><circle class="ring" cx="17" cy="${PH_ / 2}" r="${r}" stroke-dasharray="${C * f} ${C}" transform="rotate(-90 17 ${PH_ / 2})"/>`; }
      else lead = `<circle class="dot" cx="17" cy="${PH_ / 2}" r="4"/>`;
      const guarded = n && (outs(n.id, "requires").length > 0);
      let tail = "";
      if (t.children.length) tail = `<g data-tog="${esc(t.id)}"><circle class="tog" cx="${t.w - 21}" cy="${PH_ / 2}" r="10"/><text class="togt" x="${t.w - 21}" y="${PH_ / 2 + 4.5}">${open ? "−" : "+"}</text></g>`;
      else if (n) { const pw = pillW(n), px = t.w - 10 - pw;
        tail = `<g class="pill ${n.status}"><rect x="${px}" y="${PH_ / 2 - 9}" width="${pw}" height="18" rx="9"/><text x="${px + pw / 2}" y="${PH_ / 2 + 3.7}">${STATUS[n.status] || ""}</text></g>`;
        if (guarded) tail += `<rect class="lock" x="${px - 15}" y="${PH_ / 2 - 2}" width="8" height="7" rx="1.5"/><path d="M${px - 13.5},${PH_ / 2 - 2} v-2.2 a2.5,2.5 0 0 1 5,0 v2.2" fill="none" stroke="var(--muted)" stroke-width="1.4"/>`; }
      nodes += `<g class="${cls}" data-sel="${esc(t.id)}" tabindex="0" role="button" aria-label="${esc(t.label)}" transform="translate(${t.x},${t.y})" style="--c:${k[1]}">
        <rect class="p" width="${t.w}" height="${PH_}" rx="12"/>${lead}<text class="t" x="32" y="${PH_ / 2 - 3}">${esc(label)}</text><text class="d" x="32" y="${PH_ / 2 + 12.5}">${esc(t.detail)}</text>${tail}<title>${esc(t.label)}${n && n.about ? " — " + esc(n.about) : ""}</title></g>`;
    })(root);
    let maxX = 0; (function right(t) { maxX = Math.max(maxX, t.x + t.w); if (!state.collapsed.has(t.id)) t.children.forEach(right); })(root);
    mountCanvas(edges + nodes + ports, { w: maxX + 8, h: Math.max(y - ROW + PH_, PH_) });
  }

  // ---------- flow (connections) ----------
  const FW = 204, FH = 46, FGY = 12, FGX = 74, FTOP = 40;
  function chain(id) {
    const hot = new Set([id]), edges = new Set();
    const walk = (start, dir) => { const st = [start]; while (st.length) { const cur = st.pop(); for (const l of (dir === "d" ? out.get(cur) : inn.get(cur))) { if (l.type === "links") continue; edges.add(l); const nx = dir === "d" ? l.to : l.from; if (!hot.has(nx)) { hot.add(nx); st.push(nx); } } } };
    walk(id, "d"); walk(id, "u"); return { hot, edges };
  }
  function renderFlow() {
    let nodesList = BP.nodes.slice();
    if (state.area !== "all") { const base = new Set(BP.nodes.filter((n) => n.area === state.area).map((n) => n.id)); const add = new Set(base);
      BP.links.forEach((l) => { if (l.type === "links") return; if (base.has(l.from) && byId.get(l.to)?.area === "system") add.add(l.to); if (base.has(l.to) && byId.get(l.from)?.area === "system") add.add(l.from); });
      for (let i = 0; i < 2; i++) BP.links.forEach((l) => { if (add.has(l.from) && ["triggers", "uses"].includes(l.type)) add.add(l.to); });
      nodesList = BP.nodes.filter((n) => add.has(n.id)); }
    const set = new Set(nodesList.map((n) => n.id)); const cols = [[], [], [], [], [], [], []];
    const rank = { storefront: 0, account: 1, admin: 2, system: 3 };
    nodesList.sort((a, b) => (rank[a.area] - rank[b.area]) || ((a.phase ?? 9) - (b.phase ?? 9)) || a.label.localeCompare(b.label)).forEach((n) => cols[LAYER[n.type]].push(n));
    const links = BP.links.filter((l) => l.type !== "links" && set.has(l.from) && set.has(l.to));
    const pos = new Map(); const place = () => cols.forEach((c, ci) => c.forEach((n, i) => pos.set(n.id, { x: ci * (FW + FGX), y: FTOP + i * (FH + FGY), c: ci, i })));
    place();
    for (let s = 0; s < 6; s++) for (const ci of (s % 2 ? [5, 4, 3, 2, 1, 0] : [1, 2, 3, 4, 5, 6])) {
      const bary = (n) => { const nb = links.filter((l) => l.from === n.id || l.to === n.id).map((l) => pos.get(l.from === n.id ? l.to : l.from)).filter((p) => p && p.c !== ci); return nb.length ? nb.reduce((a, p) => a + p.i, 0) / nb.length : pos.get(n.id).i; };
      cols[ci].sort((a, b) => bary(a) - bary(b)); place(); }
    const maxRows = Math.max(...cols.map((c) => c.length), 1);
    const sel = state.sel && set.has(state.sel) ? chain(state.sel) : null;
    const heads = ["Pages", "On the page", "What people do", "Who's allowed", "Data", "Then", "What happens next"];
    let g = heads.map((h, i) => `<text class="colhead" x="${i * (FW + FGX) + 4}" y="20">${h}</text>`).join("");
    positions = new Map();
    for (const l of links) { const a = pos.get(l.from), b = pos.get(l.to); let d;
      if (b.c > a.c) { const x1 = a.x + FW, y1 = a.y + FH / 2, x2 = b.x, y2 = b.y + FH / 2, dx = (x2 - x1) / 2; d = `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`; }
      else { const x1 = a.x + FW, y1 = a.y + FH / 2, x2 = b.x + FW, y2 = b.y + FH / 2; d = `M${x1},${y1} C${x1 + 70},${y1} ${x2 + 70},${y2} ${x2},${y2}`; }
      g += `<path class="edge${sel ? (sel.edges.has(l) ? " hot" : " dim") : ""}" d="${d}"${b.c <= a.c ? ' stroke-dasharray="5 4"' : ""}/>`; }
    for (const n of nodesList) { const p = pos.get(n.id); positions.set(n.id, { x: p.x + FW / 2, y: p.y + FH / 2 }); const k = KIND[n.type];
      const dim = (sel && !sel.hot.has(n.id)) || (state.q && !matches(n));
      const label = clip(n.label, "600 13px", FW - 40), sub = clip(`${(KIND[n.type] || KIND.group)[0]} · ${STATUS[n.status] || ""}`, "400 11px", FW - 40);
      g += `<g class="node ${n.status}${problems.has(n.id) ? " problem" : ""}${state.sel === n.id ? " sel" : ""}${dim ? " dim" : ""}" data-sel="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.label)}" transform="translate(${p.x},${p.y})" style="--c:${k[1]}">
        <rect class="p" width="${FW}" height="${FH}" rx="11"/><circle class="dot" cx="16" cy="${FH / 2}" r="4"/><text class="t" x="29" y="${FH / 2 - 2}">${esc(label)}</text><text class="d" x="29" y="${FH / 2 + 12}">${esc(sub)}</text><title>${esc(n.label)}</title></g>`; }
    mountCanvas(g, { w: 7 * FW + 6 * FGX, h: FTOP + maxRows * (FH + FGY) });
  }

  // ---------- build plan ----------
  function renderPlan() {
    let html = "";
    for (let ph = 0; ph < PH.length; ph++) {
      const items = BP.nodes.filter((n) => n.phase === ph && (state.area === "all" || n.area === state.area) && matches(n)); if (!items.length) continue;
      const d = items.filter(done).length, pct = Math.round((d / items.length) * 100);
      const groups = Object.keys(LAYER).map((t) => [t, items.filter((n) => n.type === t)]).filter(([, a]) => a.length);
      html += `<article class="card"><header><h3>Phase ${ph} · ${PH[ph]}</h3><span class="muted">${d}/${items.length} done · ${pct}%</span></header>
        <div class="bar"><i style="width:${pct}%;background:var(--ok)"></i></div>
        ${groups.map(([t, a]) => `<div><div class="kind" style="--c:${KIND[t][1]}"><i></i>${KIND[t][0]}s</div><div class="items" style="margin-top:6px">${a.map((n) => `<button class="item ${n.status}" style="--c:${KIND[t][1]}" data-sel="${esc(n.id)}">${esc(n.label)}</button>`).join("")}</div></div>`).join("")}</article>`;
    }
    $("#stage").innerHTML = `<div class="scroll"><div class="page">${html || '<p class="muted">Nothing matches.</p>'}</div></div>`;
  }

  // ---------- brand studio ----------
  function brandContrastRows(b) {
    const pairs = [["text", "background", 4.5, "Body text on bg"], ["muted", "background", 4.5, "Muted text on bg"], ["text", "surface", 4.5, "Body text on surface"], ["primary", "background", 3, "Primary on bg"], ["accent", "background", 3, "Accent on bg"]];
    const rows = [];
    [["Light", b.colors], ["Dark", b.dark]].forEach(([label, pal]) => {
      pairs.forEach(([fg, bg, min, name]) => {
        if (!HEX_RE.test(pal[fg] || "") || !HEX_RE.test(pal[bg] || "")) { rows.push({ label, name, ratio: null, min, ok: false }); return; }
        const ratio = cr(pal[fg], pal[bg]); rows.push({ label, name, ratio, min, ok: ratio >= min });
      });
      if (HEX_RE.test(pal.primary || "")) { const fg = onCol(pal.primary); const ratio = cr(fg, pal.primary); rows.push({ label, name: "Button text on primary", ratio, min: 4.5, ok: ratio >= 4.5 }); }
    });
    return rows;
  }
  function renderBrand() {
    const b = brandState;
    ensureFont(b.fonts.display); ensureFont(b.fonts.body); ensureFont(b.fonts.mono);
    const palKey = state.brandTheme === "dark" ? "dark" : "colors";
    const pal = b[palKey];
    const colorDefs = [
      ["background", "Background"], ["surface", "Card / Surface"], ["surface2", "Subtle surface"],
      ["text", "Main text"], ["muted", "Muted text"], ["border", "Border"],
      ["primary", "Primary brand"], ["accent", "Accent"], ["focus", "Focus ring"],
    ];
    const statusDefs = [["success", "Success / Paid"], ["warning", "Warning / Pending"], ["danger", "Danger / Failed"], ["info", "Info"]];
    const fontFamilyFor = (role) => role === "display" ? `"${b.fonts.display}", system-ui, sans-serif` : role === "mono" ? `"${b.fonts.mono}", ui-monospace, monospace` : `"${b.fonts.body}", system-ui, sans-serif`;
    const logoSlot = (key, title, boxCls, hint) => {
      const val = b.logo[key] || ""; const src = safeImg(val);
      return `<div class="b-logo-card">
        <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13px">${title}</b>${val ? `<button class="ref" data-b-clear-logo="${key}">Clear</button>` : ""}</div>
        <div class="b-logo-box ${boxCls}">${src ? `<img src="${esc(src)}" alt="${esc(title)}">` : `<span class="muted" style="font-size:12px">${hint}</span>`}</div>
        <div class="b-logo-row">
          <input type="text" data-b-path="logo.${key}" value="${esc(val.startsWith("data:") ? "(uploaded image)" : val)}" placeholder="/brand/${key}.svg or URL" ${val.startsWith("data:") ? "readonly" : ""}>
          <label class="b-upload">Upload<input type="file" accept="image/svg+xml,image/png,image/webp,image/jpeg,image/x-icon" data-b-upload="${key}"></label>
        </div>
      </div>`;
    };
    const fontPicker = (role, label) => {
      const val = b.fonts[role] || "";
      const list = FONT_PRESETS[role] || [];
      const options = [...new Set([val, ...list].filter(Boolean))].map((f) => `<option value="${esc(f)}"${f === val ? " selected" : ""}>${esc(f)}</option>`).join("");
      return `<div class="b-field"><label>${label}</label>
        <select data-b-path="fonts.${role}">${options}</select>
        <input type="text" data-b-path="fonts.${role}" value="${esc(val)}" placeholder="Or type any Google / local font"></div>`;
    };
    const contrastList = brandContrastRows(b);
    const passCount = contrastList.filter((r) => r.ok).length;
    const pv = state.previewTheme === "dark" ? b.dark : b.colors;
    const pvLogo = safeImg(state.previewTheme === "dark" ? (b.logo.dark || b.logo.light) : (b.logo.light || b.logo.dark));
    const typeStyle = (k) => { const t = b.typography[k]; return `font-family:${fontFamilyFor(t.font)};font-size:${t.size};font-weight:${t.weight};line-height:${t.lineHeight};letter-spacing:${t.letterSpacing};`; };
    const pvStyle = `--pv-bg:${pv.background};--pv-surface:${pv.surface};--pv-text:${pv.text};--pv-muted:${pv.muted};--pv-border:${pv.border};--pv-primary:${pv.primary};--pv-accent:${pv.accent};--pv-focus:${pv.focus || pv.primary};--pv-rsm:${b.shape.radiusSm};--pv-rmd:${b.shape.radiusMd};--pv-rlg:${b.shape.radiusLg};--pv-bw:${b.shape.borderWidth};`;
    const dz = BP.design;
    const dirs = dz && Array.isArray(dz.directions) ? dz.directions : [];
    const designCard = !dz ? "" : `<article class="card">
        <div class="b-bar"><div><h3 style="margin:0">Design directions</h3><span class="muted" style="font-size:13px">${esc(dz.concept || "Invented from the style library for this site.")}${Array.isArray(dz.mix) && dz.mix.length ? ` · mixed from ${dz.mix.map(esc).join(", ")}` : ""}</span></div>
        ${dz.chosen ? `<span class="b-chosen">Chosen: ${esc(dz.chosen)}</span>` : `<span class="muted" style="font-size:12px">Tell your agent which one to build, or how to mix them.</span>`}</div>
        ${dz.review && typeof dz.review === "object" ? `<p class="muted" style="font-size:13px;margin:8px 0 0">Design review (${dz.review.mode === "figma" ? "in Figma" : "on the review page"}): ${dz.review.approved ? `approved ${esc(dz.review.approved.round)} on ${esc(dz.review.approved.date)}` : `round ${esc(dz.review.round || "v1")}, ${Number(dz.review.open) || 0} open note${Number(dz.review.open) === 1 ? "" : "s"}`}</p>` : ""}
        <div class="b-dirs">${dirs.map((d, i) => `<div class="b-dir${d.name === dz.chosen ? " on" : ""}">
          <div class="b-dir-head"><b>${esc(d.name || "Direction " + (i + 1))}</b><span class="muted">${esc([d.shape, d.type].filter(Boolean).join(" · "))}</span></div>
          ${d.summary ? `<p>${esc(d.summary)}</p>` : ""}
          ${d.sections && typeof d.sections === "object" ? `<ul>${Object.entries(d.sections).map(([k, v]) => `<li><b>${esc(k)}:</b> ${esc(v)}</li>`).join("")}</ul>` : ""}
          ${d.signature ? `<div><span class="muted">Signature:</span> ${esc(d.signature)}</div>` : ""}
          ${Array.isArray(d.human_touches) && d.human_touches.length ? `<div><span class="muted">Human touches:</span> ${d.human_touches.map(esc).join("; ")}</div>` : ""}
        </div>`).join("")}</div></article>`;
    $("#stage").innerHTML = `<div class="scroll"><div class="page">
      ${designCard}
      <article class="card">
        <div class="b-bar">
          <div><h3 style="margin:0">Brand &amp; Design System</h3><span class="muted" style="font-size:13px">Set your logos, light &amp; dark colours, fonts, and full type scale. Export to <code>blueprint.json</code> or <code>theme.css</code>.</span></div>
          <div class="b-actions">
            <button class="btn primary" data-b-act="dl-bp">Download blueprint.json</button>
            <button class="btn" data-b-act="copy-css">Copy theme.css</button>
            <button class="btn" data-b-act="dl-css">Download theme.css</button>
            <button class="btn" data-b-act="copy-brand">Copy brand JSON</button>
            <button class="btn" data-b-act="reset">Reset</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;border-top:1px solid var(--line);padding-top:10px">
          <span class="muted" style="font-size:12px;margin-right:4px">Quick presets:</span>
          ${Object.entries(BRAND_PRESETS).map(([pid, pr]) => `<button class="ref" data-b-preset="${pid}"><span class="b-mini-dots"><i style="background:${pr.colors.primary}"></i><i style="background:${pr.colors.accent}"></i></span>${esc(pr.label)}</button>`).join("")}
        </div>
      </article>

      <article class="card">
        <header><h3>1. Identity &amp; Logos</h3><span class="muted">Used on storefront, admin sidebar, emails, favicon &amp; invoices</span></header>
        <div class="b-grid">
          <div class="b-field"><label>Brand / site name</label><input type="text" data-b-path="name" value="${esc(b.name)}"></div>
          <div class="b-field"><label>Short tagline</label><input type="text" data-b-path="tagline" value="${esc(b.tagline)}" placeholder="One-line brand promise"></div>
          <div class="b-field"><label>Theme mode</label><select data-b-path="mode">${[["auto", "Auto (follow visitor device)"], ["auto+toggle", "Auto + theme switcher"], ["light", "Light only"], ["dark", "Dark only"]].map(([v, l]) => `<option value="${v}"${b.mode === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
          <div class="b-field"><label>Admin panel theme</label><select data-b-path="adminTheme">${[["neutral-accent", "Neutral base + brand accent (recommended)"], ["branded", "Fully branded"]].map(([v, l]) => `<option value="${v}"${b.adminTheme === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
        </div>
        <div class="b-grid">
          ${logoSlot("light", "Logo (light background)", "light", "Upload SVG/PNG or enter path")}
          ${logoSlot("dark", "Logo (dark background)", "dark", "Upload light-coloured logo")}
          ${logoSlot("favicon", "Favicon / app icon", "light", "Square SVG or PNG (32–512 px)")}
        </div>
      </article>

      <article class="card">
        <header><h3>2. Colour System &amp; WCAG Contrast</h3>
          <div class="seg" role="tablist" aria-label="Edit palette">
            <button data-b-pal="light" aria-selected="${state.brandTheme === "light"}">Light palette</button>
            <button data-b-pal="dark" aria-selected="${state.brandTheme === "dark"}">Dark palette</button>
          </div>
        </header>
        <div class="b-swatches">${colorDefs.map(([k, lblText]) => `<div class="b-swatch">
          <input type="color" data-b-path="${palKey}.${k}" value="${esc(fullHex(pal[k]))}" aria-label="${esc(lblText)} colour">
          <div class="b-sw-meta"><span>${lblText}</span><input type="text" data-b-path="${palKey}.${k}" value="${esc(pal[k] || "")}"></div>
        </div>`).join("")}</div>
        <div style="margin-top:4px"><span class="k" style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)">Fixed semantic status colours (never brand-coloured)</span></div>
        <div class="b-swatches">${statusDefs.map(([k, lblText]) => `<div class="b-swatch">
          <input type="color" data-b-path="status.${k}" value="${esc(fullHex(b.status[k]))}" aria-label="${esc(lblText)} colour">
          <div class="b-sw-meta"><span>${lblText}</span><input type="text" data-b-path="status.${k}" value="${esc(b.status[k] || "")}"></div>
        </div>`).join("")}</div>
        <div style="margin-top:6px"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px"><span class="k" style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)">Live WCAG 2.2 AA contrast check (${passCount}/${contrastList.length} pass)</span>
          <div class="b-actions"><button class="ref" data-b-act="gen-dark">Auto-generate dark palette</button>${passCount < contrastList.length ? `<button class="ref" style="border-color:var(--ok);color:var(--ok)" data-b-act="fix-contrast">Auto-fix failing contrast</button>` : ""}</div></div>
          <div class="chips" style="margin-top:6px">${contrastList.map((r) => `<span class="chip" style="border-color:${r.ok ? "var(--ok)" : "var(--bad)"};color:${r.ok ? "var(--ok)" : "var(--bad)"}">${r.ok ? "✓" : "✗"} ${r.label} · ${r.name}: ${r.ratio ? r.ratio.toFixed(1) + ":1" : "invalid"}</span>`).join("")}</div>
        </div>
      </article>

      <article class="card">
        <header><h3>3. Fonts &amp; Full Type Scale</h3><span class="muted">Heading, Medium heading, Small heading, Body 1, Body 2, Paragraph &amp; Caption (supports fluid clamp())</span></header>
        <div class="b-grid">
          ${fontPicker("display", "Display / Heading font")}
          ${fontPicker("body", "Body & UI font")}
          ${fontPicker("mono", "Monospace / Code / Prices font")}
        </div>
        <div class="b-type-table">${Object.entries(b.typography).map(([k, t]) => `<div class="b-type-row">
          <div class="b-type-controls">
            <div><b style="font-size:13px">${esc(t.label)}</b><div class="mono muted">.type-${k}</div></div>
            <div class="b-field"><label>Font</label><select data-b-path="typography.${k}.font">${[["display", "Display"], ["body", "Body"], ["mono", "Mono"]].map(([v, l]) => `<option value="${v}"${t.font === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
            <div class="b-field"><label>Mobile min</label><input type="text" data-b-path="typography.${k}.minSize" value="${esc(t.minSize || t.size)}"></div>
            <div class="b-field"><label>Desktop size</label><input type="text" data-b-path="typography.${k}.size" value="${esc(t.size)}"></div>
            <div class="b-field"><label>Weight</label><select data-b-path="typography.${k}.weight">${[400, 500, 600, 700, 800].map((w) => `<option value="${w}"${Number(t.weight) === w ? " selected" : ""}>${w}</option>`).join("")}</select></div>
            <div class="b-field"><label>Line height</label><input type="text" data-b-path="typography.${k}.lineHeight" value="${esc(String(t.lineHeight))}"></div>
            <div class="b-field"><label>Tracking</label><input type="text" data-b-path="typography.${k}.letterSpacing" value="${esc(t.letterSpacing)}"></div>
          </div>
          <div class="b-type-sample" style="${typeStyle(k)}">${esc(TYPE_SAMPLES[k] || t.label)}</div>
        </div>`).join("")}</div>
      </article>

      <article class="card">
        <header><h3>4. Shape, Spacing &amp; Motion</h3><span class="muted">Applied consistently to buttons, cards, inputs, modals and drawers</span></header>
        <div class="b-grid">
          <div class="b-field"><label>Small radius (inputs, badges)</label><input type="text" data-b-path="shape.radiusSm" value="${esc(b.shape.radiusSm)}"></div>
          <div class="b-field"><label>Medium radius (buttons, menus)</label><input type="text" data-b-path="shape.radiusMd" value="${esc(b.shape.radiusMd)}"></div>
          <div class="b-field"><label>Large radius (cards, modals)</label><input type="text" data-b-path="shape.radiusLg" value="${esc(b.shape.radiusLg)}"></div>
          <div class="b-field"><label>Border width</label><input type="text" data-b-path="shape.borderWidth" value="${esc(b.shape.borderWidth)}"></div>
          <div class="b-field"><label>Spacing base</label><input type="text" data-b-path="shape.spaceBase" value="${esc(b.shape.spaceBase)}"></div>
          <div class="b-field"><label>Motion feel</label><select data-b-path="motion.preset">${[["crisp", "Crisp (100–300ms, default)"], ["smooth", "Smooth (120–440ms)"], ["reduced", "Reduced / minimal"]].map(([v, l]) => `<option value="${v}"${(b.motion && b.motion.preset) === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
          <div class="b-field"><label>Motion level</label><select data-b-path="motion.level">${[["basic", "Basic (landing pages, simple sites)"], ["intermediate", "Intermediate (stores, booking, busy sites)"], ["advanced", "Advanced (SaaS and web apps)"]].map(([v, l]) => `<option value="${v}"${((b.motion && b.motion.level) || BP.track || "advanced") === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
        </div>
      </article>

      <article class="card">
        <header><h3>5. Live Full-Stack Preview</h3>
          <div class="seg" role="tablist" aria-label="Preview theme">
            <button data-b-prev="light" aria-selected="${state.previewTheme === "light"}">Light preview</button>
            <button data-b-prev="dark" aria-selected="${state.previewTheme === "dark"}">Dark preview</button>
          </div>
        </header>
        <div class="b-preview" style="${pvStyle}">
          <div class="b-pv-nav">
            <div class="b-pv-nav-brand">${pvLogo ? `<img src="${esc(pvLogo)}" alt="${esc(b.name)}">` : `<span style="width:24px;height:24px;border-radius:var(--pv-rsm);background:var(--pv-primary);display:inline-block"></span>`}<span style="font-family:${fontFamilyFor("display")}">${esc(b.name || BP.site)}</span></div>
            <div style="display:flex;gap:14px;font-family:${fontFamilyFor("body")};font-size:13px;color:var(--pv-muted)"><span>Shop</span><span>Orders</span><span>Account</span><span style="color:var(--pv-primary);font-weight:600">Admin</span></div>
          </div>
          <div style="display:grid;gap:8px">
            <div style="${typeStyle("caption")};color:var(--pv-accent);text-transform:uppercase">${esc(b.tagline || "Full-stack system preview")}</div>
            <div style="${typeStyle("h1")}">${esc(b.name || BP.site)}</div>
            <div style="${typeStyle("body1")};color:var(--pv-muted)">This live preview uses your exact colours, fonts, and type scale across storefront and admin surfaces.</div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:4px">
              <button class="b-pv-btn" style="background:var(--pv-primary);color:${onCol(pv.primary)};font-family:${fontFamilyFor("body")}">Primary action</button>
              <button class="b-pv-btn" style="background:var(--pv-accent);color:${onCol(pv.accent)};font-family:${fontFamilyFor("body")}">Accent action</button>
              <button class="b-pv-btn" style="background:transparent;color:var(--pv-text);border:var(--pv-bw) solid var(--pv-border);font-family:${fontFamilyFor("body")}">Secondary</button>
            </div>
          </div>
          <div class="b-grid-2">
            <div class="b-pv-card">
              <div style="${typeStyle("h2")}">Medium heading</div>
              <div style="${typeStyle("h3")}">Small heading · Card title</div>
              <div style="${typeStyle("paragraph")}">Paragraph copy sits on your surface token with automatic dark-mode adaptation and readable line length.</div>
              <div style="${typeStyle("body2")};color:var(--pv-muted)">Body 2 · Secondary meta, SKU, or helper details.</div>
              <div class="b-pv-pills">
                <span class="b-pv-pill" style="background:${b.status.success}">Paid</span>
                <span class="b-pv-pill" style="background:${b.status.warning}">Pending</span>
                <span class="b-pv-pill" style="background:${b.status.danger}">Failed</span>
                <span class="b-pv-pill" style="background:${b.status.info}">Shipped</span>
              </div>
            </div>
            <div class="b-pv-card">
              <div style="${typeStyle("h3")}">Form &amp; Focus ring</div>
              <div style="${typeStyle("body2")};color:var(--pv-muted)">Keyboard focus uses your focus token with WCAG 3:1 contrast.</div>
              <input class="b-pv-input" type="text" value="customer@example.com" readonly aria-label="Example focused input">
              <div style="font-family:${fontFamilyFor("mono")};font-size:13px;color:var(--pv-muted)">Order #1042 · ৳ 2,450.00</div>
            </div>
          </div>
        </div>
      </article>
    </div></div>`;
  }
  function setBrandPath(dotPath, val) {
    const parts = dotPath.split(".");
    let cur = brandState;
    for (let i = 0; i < parts.length - 1; i++) { if (!cur[parts[i]]) cur[parts[i]] = {}; cur = cur[parts[i]]; }
    const last = parts[parts.length - 1];
    cur[last] = last === "weight" ? Number(val) || 400 : last === "lineHeight" ? (isNaN(Number(val)) ? val : Number(val)) : val;
    saveBrand();
  }

  // ---------- maintenance console (plain-language incidents) ----------
  function renderMaintenance() {
    const open = incState.filter((i) => i.status !== "fixed");
    const fixed = incState.filter((i) => i.status === "fixed");
    const list = state.incFilter === "open" ? open : state.incFilter === "fixed" ? fixed : incState;
    const nodeOpts = BP.nodes.filter((n) => ["page", "action"].includes(n.type)).map((n) => `<option value="${esc(n.id)}">${esc(n.label)} (${esc(n.id)})</option>`).join("");
    $("#stage").innerHTML = `<div class="scroll"><div class="page">
      <article class="card">
        <div class="b-bar">
          <div><h3 style="margin:0">Maintenance Console</h3><span class="muted" style="font-size:13px">Plain-language log of anything that broke: who clicked what, when, why it failed, and how it was fixed.</span></div>
          <div class="b-actions">
            <div class="seg" role="tablist" aria-label="Filter incidents">
              <button data-m-filter="all" aria-selected="${state.incFilter === "all"}">All (${incState.length})</button>
              <button data-m-filter="open" aria-selected="${state.incFilter === "open"}">Open (${open.length})</button>
              <button data-m-filter="fixed" aria-selected="${state.incFilter === "fixed"}">Fixed (${fixed.length})</button>
            </div>
            <button class="btn" data-m-act="dl-inc">Download incidents.json</button>
          </div>
        </div>
        ${list.length ? list.map((inc) => `<div class="m-inc ${inc.status === "fixed" ? "fixed" : "open"}">
          <div class="m-meta">
            <span class="chip" style="border-color:${inc.status === "fixed" ? "var(--ok)" : "var(--bad)"};color:${inc.status === "fixed" ? "var(--ok)" : "var(--bad)"}">${esc(inc.id)} · ${esc(inc.status)}</span>
            <span class="chip">${esc(inc.severity || "high")}</span>
            ${inc.node && byId.has(inc.node) ? `<button class="ref" data-sel="${esc(inc.node)}">Jump to: ${esc(byId.get(inc.node).label)}</button>` : ""}
            <span>${esc((inc.occurred_at || "").replace("T", " ").slice(0, 16))} UTC</span>
            ${inc.count > 1 ? `<span class="chip">${inc.count}×</span>` : ""}
          </div>
          <p class="m-sentence">${esc(inc.summary)}</p>
          ${inc.fix ? `<div style="font-size:13px;color:var(--ok)"><b>Fixed:</b> ${esc(inc.fix)}${inc.commit ? ` · <span class="mono">${esc(inc.commit)}</span>` : ""}</div>` : `<div style="font-size:13px;color:var(--muted)"><b>Next step:</b> ${esc(inc.next_step || "Run blueprint.mjs impact, write a failing test, fix and resolve.")}</div>`}
          ${inc.lesson ? `<div style="font-size:12px;color:var(--muted)"><b>Lesson saved:</b> ${esc(inc.lesson)}</div>` : ""}
          ${inc.status !== "fixed" ? `<div><button class="btn" data-m-resolve="${esc(inc.id)}">Mark fixed</button></div>` : ""}
        </div>`).join("") : `<p class="muted" style="margin:6px 0">No incidents in this view. Your system is healthy. Anything broken in staging or production can be logged here via <code>blueprint.mjs incident add</code> or the form below.</p>`}
      </article>
      <article class="card">
        <header><h3>Log an issue in plain words</h3><span class="muted">Describe what broke so any team member or coding agent can fix it fast</span></header>
        <div class="b-grid">
          <div class="b-field"><label>Which button or page?</label><select id="m-node">${nodeOpts}</select></div>
          <div class="b-field"><label>Who hit it?</label><input type="text" id="m-who" placeholder="e.g. Customer usr_8f2a / Moderator usr_3c91"></div>
          <div class="b-field"><label>What did they click or do?</label><input type="text" id="m-what" placeholder="e.g. clicked Place Order"></div>
          <div class="b-field"><label>Why did it break? (plain words)</label><input type="text" id="m-cause" placeholder="e.g. bKash payment API timed out"></div>
          <div class="b-field"><label>Severity</label><select id="m-sev"><option value="high">High</option><option value="critical">Critical</option><option value="medium">Medium</option><option value="low">Low</option></select></div>
        </div>
        <div><button class="btn primary" data-m-act="add-inc">Log incident</button></div>
      </article>
    </div></div>`;
  }

  // ---------- security ----------
  function securityChecks() {
    const staffA = BP.nodes.filter((n) => n.type === "action" && n.access === "staff");
    const staffP = BP.nodes.filter((n) => n.type === "page" && n.access === "staff");
    const guardedUp = (p) => { let c = p; while (c) { if (outs(c.id, "requires").length) return true; c = byId.get(c.parent); } return false; };
    const sys = BP.nodes.filter((n) => n.type === "action" && n.access === "system");
    const res = BP.security; const fails = res ? res.checks.filter((c) => c.status === "fail") : [];
    const bad = fails.filter((c) => ["critical", "high"].includes(c.severity));
    const req = BP.required || [];
    const ran = res ? new Set(res.checks.filter((c) => c.status !== "todo").map((c) => c.id)) : new Set();
    const missing = req.filter((id) => !ran.has(id));
    return [
      { t: "Every staff action checks a permission on the server", ok: staffA.every((n) => outs(n.id, "requires").length), d: `${staffA.filter((n) => outs(n.id, "requires").length).length}/${staffA.length} actions` },
      { t: "Every staff page is guarded", ok: staffP.every(guardedUp), d: `${staffP.filter(guardedUp).length}/${staffP.length} pages` },
      { t: "Every webhook and system endpoint verifies its requests", ok: sys.every((n) => n.verify), d: `${sys.filter((n) => n.verify).length}/${sys.length} endpoints` },
      { t: "Attack and API tests have been run", ok: !!res, d: res ? `${res.checks.length} tests on ${String(res.ran_at || "").slice(0, 10)}` : "Run the attack suite in Phase 8" },
      { t: "Every required test from the blueprint was run", ok: !!res && !missing.length, d: res ? (missing.length ? `${missing.length} not run yet` : `all ${req.length} run`) : `${req.length} required` },
      { t: "No failing high or critical tests", ok: !!res && !bad.length, d: res ? (bad.length ? `${bad.length} failing` : "none failing") : "—" },
      { t: "Security certificate issued", ok: !!BP.certificate && !BP.certificate.expired, d: BP.certificate ? (BP.certificate.expired ? "expired, re-run certify" : `valid until ${BP.certificate.valid_until.slice(0, 10)}`) : "not yet" },
    ];
  }
  function renderSecurity() {
    const checks = securityChecks(); const ok = checks.filter((c) => c.ok).length; const pct = Math.round((ok / checks.length) * 100);
    const r = 30, C = 2 * Math.PI * r;
    const res = BP.security, cert = BP.certificate;
    const rows = res ? res.checks.slice().sort((a, b) => ({ fail: 0, todo: 1, accepted: 2, pass: 3 }[a.status] - { fail: 0, todo: 1, accepted: 2, pass: 3 }[b.status])).map((c) =>
      `<div class="check"><span class="ic ${c.status === "pass" ? "pass" : c.status === "fail" ? "fail" : c.status === "accepted" ? "acc" : "todo"}">${c.status === "pass" ? "✓" : c.status === "fail" ? "!" : c.status === "accepted" ? "~" : "·"}</span>
       <span>${esc(c.title || c.id)}<small>${esc(c.category || "")}${c.evidence ? " · " + esc(c.evidence) : ""}</small></span><span class="chip">${esc(c.severity || "")}</span></div>`).join("") : "";
    $("#stage").innerHTML = `<div class="scroll"><div class="page">
      <article class="card"><div class="score"><svg viewBox="0 0 74 74" aria-hidden="true"><circle cx="37" cy="37" r="${r}" fill="none" stroke="var(--line)" stroke-width="7"/><circle cx="37" cy="37" r="${r}" fill="none" stroke="${pct === 100 ? "var(--ok)" : "var(--accent)"}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * pct) / 100} ${C}" transform="rotate(-90 37 37)"/><text x="37" y="42" text-anchor="middle" style="font:700 15px var(--font);fill:var(--ink)">${pct}%</text></svg>
        <div><h3 style="margin:0">Security readiness</h3><p class="muted" style="margin:4px 0 0">${ok} of ${checks.length} checks pass. Built from the blueprint and the attack-suite results.</p></div></div>
        <div class="checks">${checks.map((c) => `<div class="check"><span class="ic ${c.ok ? "pass" : "todo"}">${c.ok ? "✓" : "·"}</span><span>${esc(c.t)}<small>${esc(c.d)}</small></span><span></span></div>`).join("")}</div></article>
      ${readinessCard()}
      ${cert ? `<article class="cert"><span class="kind" style="--c:var(--ok)"><i></i>Certificate</span><h3 style="margin:2px 0">${cert.expired ? "Expired: re-run the checks" : "Passed the Nomsmin security checklist"}</h3>
        <span class="muted">Issued ${esc(cert.issued_at.slice(0, 10))} · valid until ${esc(cert.valid_until.slice(0, 10))} · ${esc(String(cert.stats.tests))} tests</span><span class="mono">Fingerprint ${esc(cert.fingerprint)}</span><small class="muted">${esc(cert.disclaimer)}</small></article>`
        : `<article class="cert none"><h3 style="margin:0">No certificate yet</h3><span class="muted">After Phase 8, record the attack-suite results in <code>security-results.json</code>, then run <code>blueprint.mjs certify</code>. It issues a certificate only if every required test was run and nothing high or critical fails.</span></article>`}
      ${res ? `<article class="card"><header><h3>Test results</h3><span class="muted">${esc(res.target || "")}</span></header><div class="checks">${rows}</div></article>` : ""}
    </div></div>`;
  }

  // ---------- roadmap (every step from idea to a looked-after live site) ----------
  function renderRoadmap() {
    const rm = BP.roadmap; if (!rm) { $("#stage").innerHTML = '<div class="scroll"><div class="page"><p class="muted">Run blueprint.mjs roadmap to build the roadmap.</p></div></div>'; return; }
    const WHO = { you: "You", nomsmin: "Nomsmin", both: "You + Nomsmin" }, PRI = { must: "Must do", recommended: "Recommended", optional: "Optional", later: "After launch" };
    const IC = { done: ["pass", "✓"], doing: ["acc", "~"], skipped: ["todo", "–"], todo: ["todo", "·"] };
    const next = rm.steps.find((s) => s.id === rm.next); const r = 30, C = 2 * Math.PI * r, pct = rm.progress.pct;
    const cards = rm.stages.map((st) => { const mine = rm.steps.filter((s) => s.stage === st.id); if (!mine.length) return "";
      const d = mine.filter((s) => s.status === "done" || s.status === "skipped").length;
      return `<article class="card"><header><h3>${esc(st.label)}</h3><span class="muted">${d}/${mine.length}</span></header><p class="muted" style="margin:-4px 0 6px;font-size:13px">${esc(st.plain)}</p><div class="checks">${mine.map((s) =>
        `<div class="check"><span class="ic ${IC[s.status][0]}">${IC[s.status][1]}</span><span${s.status === "skipped" ? ' style="opacity:.55;text-decoration:line-through"' : ""}>${esc(s.title)}<small>${esc(s.why)}<br>${esc(WHO[s.who])} · ${esc(s.time)} · ${esc(s.cost)}</small></span><span class="chip"${s.priority === "must" ? ' style="color:var(--ink);border-color:var(--ink)"' : ""}>${esc(PRI[s.priority])}</span></div>`).join("")}</div></article>`; }).join("");
    $("#stage").innerHTML = `<div class="scroll"><div class="page">
      <article class="card"><div class="score"><svg viewBox="0 0 74 74" aria-hidden="true"><circle cx="37" cy="37" r="${r}" fill="none" stroke="var(--line)" stroke-width="7"/><circle cx="37" cy="37" r="${r}" fill="none" stroke="${pct === 100 ? "var(--ok)" : "var(--accent)"}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * pct) / 100} ${C}" transform="rotate(-90 37 37)"/><text x="37" y="42" text-anchor="middle" style="font:700 15px var(--font);fill:var(--ink)">${pct}%</text></svg>
        <div><h3 style="margin:0">Your roadmap to a live site</h3><p class="muted" style="margin:4px 0 0">${rm.progress.done} of ${rm.progress.total} launch steps done${rm.goal ? ` · Goal: ${esc(rm.goal)}` : ""}.${next ? ` <b style="color:var(--ink)">Next: ${esc(next.title)}</b> (${esc(WHO[next.who])}).` : ""}</p>
        <p class="muted" style="margin:4px 0 0;font-size:12px">Mark your own steps done or skipped in blueprint.json under <code>roadmap.steps</code>; Nomsmin ticks the rest from the build and test results.</p></div></div></article>
      ${cards}
    </div></div>`;
  }
  function readinessCard() {
    const rd = BP.readiness; if (!rd) return `<article class="cert none"><h3 style="margin:0">Launch readiness: not measured yet</h3><span class="muted">Run <code>blueprint.mjs readiness</code> to score the six checks beyond security: grows with traffic, industry standard, fast and smooth, clean code, tested, and server and database.</span></article>`;
    const col = { green: "var(--ok)", amber: "var(--warn)", red: "var(--bad)" };
    return `<article class="card"><header><h3>Launch readiness: ${rd.score}/100${rd.no_code ? " (no app code yet)" : ""}</h3><span class="muted">${esc(String(rd.generated_at || "").slice(0, 10))}</span></header>
      <div class="checks">${rd.areas.map((a) => { const mine = rd.findings.filter((f) => f.area === a.id && !f.waived);
        return `<div class="check"><span class="ic" style="background:${col[a.light]}">${a.light === "green" ? "✓" : "!"}</span><span>${esc(a.label)}<small>${mine.length ? mine.slice(0, 3).map((f) => esc(f.message)).join("<br>") + (mine.length > 3 ? `<br>…and ${mine.length - 3} more` : "") : esc(a.plain)}</small></span><span class="chip">${a.score}</span></div>`; }).join("")}</div></article>`;
  }

  // ---------- details (right panel) ----------
  function story(n) {
    const p = []; const line = (k, v) => { if (v) p.push(`<p><span class="k">${k}</span>${v}</p>`); };
    const ref = (x) => x ? `<button class="ref" data-sel="${esc(x.id)}">${esc(x.label)}</button>` : ""; const list = (a) => a.filter(Boolean).map(ref).join("");
    if (n.type === "page") { line("Where", `${AREA[n.area]}${n.route ? ` at <span class="mono">${esc(n.route)}</span>` : ""}`); if (n.parent) line("Inside", ref(byId.get(n.parent)));
      line("Who can open it", ACCESS[n.access] + (outs(n.id, "requires").length ? "<br>" + list(outs(n.id, "requires")) : "")); line("Shows", list(outs(n.id, "shows")));
      line("People can", list([...outs(n.id, "calls"), ...outs(n.id, "shows").flatMap((s) => outs(s.id, "calls"))])); line("Uses data from", list(outs(n.id, "reads"))); line("Goes to", list(outs(n.id, "links"))); }
    else if (n.type === "section") { line("Part of", list(ins(n.id, "shows"))); line("People can", list(outs(n.id, "calls"))); line("Uses data from", list(outs(n.id, "reads"))); }
    else if (n.type === "action") { line("Started from", list(ins(n.id, "calls"))); line("Who can do it", ACCESS[n.access] + (outs(n.id, "requires").length ? "<br>" + list(outs(n.id, "requires")) : ""));
      if (n.verify) line("Why it's trusted", esc(n.verify)); line("Looks at", list(outs(n.id, "reads"))); line("Changes", list(outs(n.id, "writes"))); line("Then", list(outs(n.id, "emits"))); line("Talks to", list(outs(n.id, "uses"))); }
    else if (n.type === "permission") { line("Lets staff", list(ins(n.id, "requires").filter((x) => x.type === "action"))); line("Opens pages", list(ins(n.id, "requires").filter((x) => x.type === "page"))); }
    else if (n.type === "table") { line("Changed by", list(ins(n.id, "writes"))); line("Shown or used by", list(ins(n.id, "reads"))); }
    else if (n.type === "event") { line("Happens when", list(ins(n.id, "emits"))); line("Then", list(outs(n.id, "triggers"))); }
    else { line("Triggered by", list(ins(n.id, "triggers"))); line("Changes", list(outs(n.id, "writes"))); line("Talks to", list(outs(n.id, "uses"))); line("Used by", list(ins(n.id, "uses"))); }
    return p.join("");
  }
  function renderDetails() {
    const el = $("#details"); const n = byId.get(state.sel);
    if (n) { const k = KIND[n.type];
      el.innerHTML = `<span class="kind" style="--c:${k[1]}"><i></i>${k[0]}</span><h2>${esc(n.label)}</h2>
        <div class="chips"><span class="chip s-${n.status}">${n.status}</span>${n.phase !== undefined ? `<span class="chip">Phase ${n.phase} · ${PH[n.phase]}</span>` : ""}${n.file ? `<span class="chip mono">${esc(n.file)}</span>` : ""}</div>
        ${problems.has(n.id) ? `<div class="warn">Staff action with no permission. Anyone signed in as staff could call it. Add a "requires" link and a server-side check.</div>` : ""}
        ${n.about ? `<p>${esc(n.about)}</p>` : ""}<div class="story">${story(n)}</div>
        ${state.editingNode ? `<div class="ed-box">
          <div class="b-field"><label>Label</label><input type="text" id="ed-label" value="${esc(n.label)}"></div>
          ${n.type === "page" ? `<div class="b-field"><label>Route</label><input type="text" id="ed-route" value="${esc(n.route || "")}"></div>` : ""}
          <div class="b-grid" style="grid-template-columns:1fr 1fr">
            <div class="b-field"><label>Phase</label><select id="ed-phase">${PH.map((p, i) => `<option value="${i}"${Number(n.phase) === i ? " selected" : ""}>${i} · ${p}</option>`).join("")}</select></div>
            <div class="b-field"><label>Status</label><select id="ed-status">${["planned", "building", "built", "tested"].map((s) => `<option value="${s}"${n.status === s ? " selected" : ""}>${s}</option>`).join("")}</select></div>
          </div>
          <div class="b-field"><label>Plain-language description</label><textarea id="ed-about" rows="2">${esc(n.about || "")}</textarea></div>
          <div class="b-actions"><button class="btn primary" data-ed-save="${esc(n.id)}">Save changes</button><button class="btn" data-b-act="dl-bp">Download JSON</button><button class="btn" data-ed-toggle="0">Cancel</button></div>
        </div>` : ""}
        <div class="chips" style="margin-top:16px">${!state.editingNode ? `<button class="btn" data-ed-toggle="1">Edit node</button>` : ""}${state.view !== "map" ? `<button class="btn" data-go="map">Show on the map</button>` : ""}${state.view !== "flow" ? `<button class="btn" data-go="flow">Show its connections</button>` : ""}<button class="btn" data-clear="1">Clear</button></div>`;
      return; }
    const sec = securityChecks(); const okc = sec.filter((c) => c.ok).length;
    const openIncCount = incState.filter((i) => i.status !== "fixed").length;
    const area = (id) => { const t = buildTree().children.find((a) => a.id === id); return t ? stats(t) : null; };
    const b = brandState;
    el.innerHTML = `<span class="kind" style="--c:var(--accent)"><i></i>Overview</span><h2>${esc(BP.site)}</h2>${BP.description ? `<p class="muted">${esc(BP.description)}</p>` : ""}
      <div class="story">${["__area_storefront", "__area_account", "__area_admin", "__area_system"].map((id) => { const s = area(id); if (!s || !s.n) return ""; const pct = Math.round((s.d / s.n) * 100);
        return `<div><span class="k">${AREA[id.replace("__area_", "")]}</span><div class="bar" style="margin:4px 0"><i style="width:${pct}%;background:var(--ok)"></i></div><span class="muted" style="font-size:12px">${s.d}/${s.n} built · ${pct}%</span></div>`; }).join("")}
        <div><span class="k">Brand &amp; Typography</span><span class="b-mini-dots"><i style="background:${esc(b.colors.background)}"></i><i style="background:${esc(b.colors.primary)}"></i><i style="background:${esc(b.colors.accent)}"></i><i style="background:${esc(b.dark.background)}"></i></span>${esc(b.fonts.display)} / ${esc(b.fonts.body)} · <button class="ref" data-go="brand">Edit</button></div>
        <div><span class="k">Security readiness</span>${okc}/${sec.length} checks pass · <button class="ref" data-go="security">Open</button></div>
        <div><span class="k">Maintenance console</span>${openIncCount ? `<span style="color:var(--bad);font-weight:600">${openIncCount} open issue${openIncCount > 1 ? "s" : ""}</span>` : `<span style="color:var(--ok)">System healthy (0 open)</span>`} · <button class="ref" data-go="maintenance">Open</button></div></div>
      ${state.addingNode ? `<div class="ed-box">
        <b style="font-size:13px">Add node to blueprint</b>
        <div class="b-field"><label>Type</label><select id="add-type"><option value="page">Page</option><option value="action">Action</option></select></div>
        <div class="b-field"><label>Area</label><select id="add-area"><option value="storefront">Storefront</option><option value="account">Account</option><option value="admin">Admin</option></select></div>
        <div class="b-field"><label>Label</label><input type="text" id="add-label" placeholder="e.g. Wishlist"></div>
        <div class="b-field"><label>Route (if page)</label><input type="text" id="add-route" placeholder="e.g. /account/wishlist"></div>
        <div class="b-actions"><button class="btn primary" data-add-save="1">Add to map</button><button class="btn" data-add-toggle="0">Cancel</button></div>
      </div>` : `<div class="chips" style="margin-top:10px"><button class="btn" data-add-toggle="1">+ Add page / action</button><button class="btn" data-b-act="dl-bp">Download JSON</button></div>`}
      <div class="legend">${["page", "section", "action", "permission", "table", "event", "email"].map((t) => `<span style="--c:${KIND[t][1]}"><i></i>${t === "email" ? "Email, job or service" : KIND[t][0]}</span>`).join("")}
        <span><i class="box" style="border:1.2px dashed var(--edge)"></i>Dashed = planned</span><span><i class="box" style="border:1.6px solid var(--bad)"></i>Red = staff action with no permission</span></div>
      <p class="muted" style="font-size:13px">Click anything on the map to inspect or edit it. Use <b>[</b> and <b>]</b> to show or hide the side panels.</p>`;
  }

  // ---------- render + events ----------
  function render() {
    const app = $("#app"); app.classList.toggle("no-left", !state.left); app.classList.toggle("no-right", !state.right);
    $("#tg-left").setAttribute("aria-pressed", String(state.left)); $("#tg-right").setAttribute("aria-pressed", String(state.right));
    document.querySelectorAll(".seg button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === state.view)));
    renderOutline(); renderDetails();
    if (state.view === "map") renderMap(); else if (state.view === "flow") renderFlow(); else if (state.view === "brand") renderBrand(); else if (state.view === "plan") renderPlan(); else if (state.view === "roadmap") renderRoadmap(); else if (state.view === "maintenance") renderMaintenance(); else renderSecurity();
  }
  function select(id, fly) {
    state.sel = id; state.editingNode = false; if (!state.right) { state.right = true; store.set("right", true); }
    if (["plan", "security", "brand", "maintenance", "roadmap"].includes(state.view)) { if (byId.has(id) || id.startsWith("__")) state.view = byId.has(id) && !["brand", "maintenance", "roadmap"].includes(state.view) ? state.view : "map"; }
    // expand ancestors on the map so the node is visible
    if (state.view === "map") { const root = buildTree(); (function find(t, path) { if (t.id === id) path.forEach((p) => state.collapsed.delete(p)); t.children.forEach((c) => find(c, [...path, t.id])); })(root, []); }
    render(); if (fly && positions.has(id)) { const p = positions.get(id); centerOn(p.x, p.y); }
  }
  function toggle(id) { state.collapsed.has(id) ? state.collapsed.delete(id) : state.collapsed.add(id); store.set("collapsed", [...state.collapsed]); render(); }
  function setPanel(which, v) { state[which] = v; store.set(which, v); render(); if (!state.touched[state.view]) requestAnimationFrame(() => fit(layoutSize.w, layoutSize.h)); }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tog],[data-sel],[data-view],[data-go],[data-clear],[data-z],[data-b-pal],[data-b-prev],[data-b-act],[data-b-preset],[data-b-clear-logo],[data-m-filter],[data-m-act],[data-m-resolve],[data-ed-toggle],[data-ed-save],[data-add-toggle],[data-add-save],#tg-left,#tg-right"); if (!t) return;
    if (t.id === "tg-left") return setPanel("left", !state.left);
    if (t.id === "tg-right") return setPanel("right", !state.right);
    if (t.dataset.bPal) { state.brandTheme = t.dataset.bPal; return renderBrand(); }
    if (t.dataset.bPrev) { state.previewTheme = t.dataset.bPrev; return renderBrand(); }
    if (t.dataset.bClearLogo) { setBrandPath("logo." + t.dataset.bClearLogo, ""); return renderBrand(); }
    if (t.dataset.bPreset) {
      const p = BRAND_PRESETS[t.dataset.bPreset];
      if (p) { brandState.fonts = clone(p.fonts); brandState.colors = clone(p.colors); brandState.dark = clone(p.dark); brandState.shape = clone(p.shape); saveBrand(); renderBrand(); renderDetails(); toast("Applied " + p.label + " preset"); }
      return;
    }
    if (t.dataset.bAct) {
      const a = t.dataset.bAct;
      if (a === "dl-bp") { downloadText("blueprint.json", buildUpdatedBlueprintJson(), "application/json"); toast("Downloaded blueprint.json"); }
      else if (a === "dl-css") { downloadText("theme.css", buildThemeCss(brandState), "text/css"); toast("Downloaded theme.css"); }
      else if (a === "copy-css") copyText(buildThemeCss(brandState), "theme.css");
      else if (a === "copy-brand") copyText(JSON.stringify(brandState, null, 2), "brand JSON");
      else if (a === "gen-dark") { generateDarkFromLight(brandState); renderBrand(); renderDetails(); toast("Generated dark palette from light theme"); }
      else if (a === "fix-contrast") { autoFixContrast(brandState); renderBrand(); renderDetails(); toast("Snapped colours to WCAG AA contrast"); }
      else if (a === "reset") { brandState = clone(BP.brand); saveBrand(); render(); toast("Reset brand to saved blueprint"); }
      return;
    }
    if (t.dataset.mFilter) { state.incFilter = t.dataset.mFilter; return renderMaintenance(); }
    if (t.dataset.mResolve) {
      const inc = incState.find((i) => i.id === t.dataset.mResolve);
      if (inc) { inc.status = "fixed"; inc.resolved_at = new Date().toISOString(); inc.fix = "Marked fixed from Maintenance Console"; saveInc(); renderMaintenance(); renderDetails(); toast("Marked " + inc.id + " fixed"); }
      return;
    }
    if (t.dataset.mAct === "dl-inc") { downloadText("incidents.json", JSON.stringify({ nomsmin_incidents: 1, site: BP.site, updated: new Date().toISOString(), incidents: incState }, null, 2) + "\n", "application/json"); toast("Downloaded incidents.json"); return; }
    if (t.dataset.mAct === "add-inc") {
      const nodeId = ($("#m-node") && $("#m-node").value) || null;
      const who = ($("#m-who") && $("#m-who").value.trim()) || "A visitor";
      const what = ($("#m-what") && $("#m-what").value.trim()) || "clicked an action";
      const cause = ($("#m-cause") && $("#m-cause").value.trim()) || "an unexpected error occurred";
      const sev = ($("#m-sev") && $("#m-sev").value) || "high";
      const n = byId.get(nodeId);
      const when = new Date().toISOString();
      const nextNum = incState.reduce((m, i) => Math.max(m, Number(String(i.id || "").replace(/\D/g, "")) || 0), 0) + 1;
      const id = "INC-" + String(nextNum).padStart(2, "0");
      const where = (n && (n.route || n.label)) || "the site";
      incState.unshift({ id, status: "open", severity: sev, occurred_at: when, node: nodeId, route: where, who, what, cause, count: 1, summary: `At ${when.replace("T", " ").slice(0, 16)} UTC, ${who} ${what} on ${where}, and it failed because ${cause}.`, next_step: "Run blueprint.mjs impact, write a failing regression test, fix and resolve.", fix: null, commit: null, lesson: null });
      saveInc(); renderMaintenance(); renderDetails(); toast("Logged " + id); return;
    }
    if (t.dataset.edToggle !== undefined) { state.editingNode = t.dataset.edToggle === "1"; return renderDetails(); }
    if (t.dataset.edSave) {
      const n = byId.get(t.dataset.edSave);
      if (n) {
        if ($("#ed-label")) n.label = $("#ed-label").value.trim() || n.label;
        if ($("#ed-route")) n.route = $("#ed-route").value.trim();
        if ($("#ed-phase")) n.phase = Number($("#ed-phase").value);
        if ($("#ed-status")) n.status = $("#ed-status").value;
        if ($("#ed-about")) n.about = $("#ed-about").value.trim();
        state.editingNode = false; render(); toast("Updated " + n.label + ". Download blueprint.json to save");
      }
      return;
    }
    if (t.dataset.addToggle !== undefined) { state.addingNode = t.dataset.addToggle === "1"; return renderDetails(); }
    if (t.dataset.addSave) {
      const type = $("#add-type").value, area = $("#add-area").value, label = $("#add-label").value.trim(), routeVal = $("#add-route").value.trim();
      if (!label) { toast("Enter a label first"); return; }
      const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
      const id = `${type}.${slug}`;
      if (byId.has(id)) { toast("Node " + id + " already exists"); return; }
      const nn = { id, type, label, area, access: area === "admin" ? "staff" : area === "account" ? "user" : "public", ...(type === "page" ? { route: routeVal || "/" + slug } : {}), phase: 4, status: "planned", about: "" };
      BP.nodes.push(nn); byId.set(id, nn); out.set(id, []); inn.set(id, []);
      state.addingNode = false; state.sel = id; render(); toast("Added " + label + ". Download blueprint.json to save"); return;
    }
    if (t.dataset.z) { if (t.dataset.z === "fit") fit(layoutSize.w, layoutSize.h); else zoomBy(t.dataset.z === "in" ? 1.2 : 1 / 1.2); return; }
    if (t.dataset.tog) { e.stopPropagation(); return toggle(t.dataset.tog); }
    if (t.dataset.view) { state.view = t.dataset.view; location.hash = state.view; return render(); }
    if (t.dataset.go) { state.view = t.dataset.go; location.hash = state.view; render(); if (state.sel && positions.has(state.sel)) { const p = positions.get(state.sel); centerOn(p.x, p.y); } return; }
    if (t.dataset.clear) { state.sel = null; state.editingNode = false; return render(); }
    if (t.dataset.sel) { if (narrow() && t.closest("#outline")) state.left = false; return select(t.dataset.sel, !t.closest("#canvas")); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.bUpload) {
      const f = t.files && t.files[0]; if (!f) return;
      if (f.size > 512 * 1024) { toast("Logo file should be under 512 KB"); return; }
      const r = new FileReader();
      r.onload = () => { setBrandPath("logo." + t.dataset.bUpload, String(r.result || "")); renderBrand(); toast("Loaded " + f.name); };
      r.readAsDataURL(f); return;
    }
    if (t.dataset && t.dataset.bPath) { setBrandPath(t.dataset.bPath, t.value); renderBrand(); renderDetails(); }
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.bPath && t.type === "color") { setBrandPath(t.dataset.bPath, t.value); renderBrand(); renderDetails(); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input,select,textarea")) return;
    if (e.key === "[") return setPanel("left", !state.left);
    if (e.key === "]") return setPanel("right", !state.right);
    if (e.key === "Escape" && state.sel) { state.sel = null; return render(); }
    if ((e.key === "Enter" || e.key === " ") && e.target.dataset && e.target.dataset.sel) { e.preventDefault(); select(e.target.dataset.sel, true); }
  });
  $("#q").addEventListener("input", (e) => { state.q = e.target.value.trim().toLowerCase(); render(); });
  $("#area").addEventListener("change", (e) => { state.area = e.target.value; state.fitted = {}; render(); });
  // pan + pinch + wheel on the canvas
  const pts = new Map(); let pan = null, pinch = null;
  const stage = $("#stage");
  stage.addEventListener("pointerdown", (e) => { const cv = e.target.closest("#canvas"); if (!cv || e.target.closest(".node")) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { const c = cam(); pan = { x: e.clientX, y: e.clientY, cx: c.x, cy: c.y }; cv.classList.add("grabbing"); }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: cam().k }; pan = null; } });
  stage.addEventListener("pointermove", (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; const r = $("#canvas").getBoundingClientRect(); const d = Math.hypot(a.x - b.x, a.y - b.y); zoomBy((pinch.k * d / pinch.d) / cam().k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); return; }
    if (pan) { state.touched[state.view] = true; const c = cam(); c.x = pan.cx + e.clientX - pan.x; c.y = pan.cy + e.clientY - pan.y; applyCam(); } });
  const end = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { pan = null; const cv = $("#canvas"); if (cv) cv.classList.remove("grabbing"); } };
  stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
  stage.addEventListener("wheel", (e) => { if (!e.target.closest("#canvas")) return; e.preventDefault(); const r = $("#canvas").getBoundingClientRect();
    if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 1.5 && !e.shiftKey && e.deltaMode === 0 && Math.abs(e.deltaY) >= 40) zoomBy(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top);
    else { state.touched[state.view] = true; const c = cam(); c.x -= e.deltaX; c.y -= e.deltaY; applyCam(); } }, { passive: false });
  const route = () => { const h = location.hash.slice(1); if (["map", "flow", "brand", "roadmap", "plan", "security", "maintenance"].includes(h)) state.view = h; render(); };
  window.addEventListener("hashchange", route);
  let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => {
    let changed = false;
    if (store.get("left", null) === null && state.left !== !narrow()) { state.left = !narrow(); changed = true; }
    if (store.get("right", null) === null && state.right !== !narrow()) { state.right = !narrow(); changed = true; }
    if (changed) render();
    if ((state.view === "map" || state.view === "flow") && !state.touched[state.view]) fit(layoutSize.w, layoutSize.h);
  }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (state.view === "map" || state.view === "flow") { render(); refit(); } });
  route();
}

function renderHtml(bp, v, { fragment, security, certificate, incidents, readiness, roadmap }) {
  const phases = ACTIVE_PHASES;
  const data = { site: bp.meta.site, track: bp.meta.track, phases, updated: bp.meta.updated, description: bp.meta.description, brand: normaliseBrand(bp.meta.brand, bp.meta.site), design: bp.meta.design || null, nodes: bp.nodes,
    links: bp.links.map((l) => ({ from: l.from, type: l.type, to: l.to })), problems: problemIds(bp),
    security: security || null, certificate: certificate ? { ...certificate, expired: Date.parse(certificate.valid_until) < Date.now() } : null, required: requiredChecks(bp).ids, incidents: incidents || [], readiness: readiness || null, roadmap: roadmap || buildRoadmap(bp, { phases: ACTIVE_PHASES, track: bp.meta.track }) };
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const fonts = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap">`;
  const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const body = `<title>${esc(bp.meta.site)} Blueprint</title>
${fragment ? `<meta name="claude:viewport-fit-sides" content="cover">\n` : ""}${fonts}
<style>${CSS}</style>
<div class="app" id="app">
  <header class="topbar">
    <button class="iconbtn" id="tg-left" aria-label="Show or hide the outline" title="Outline  [">${icon('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>')}</button>
    <div class="site"><b>${esc(bp.meta.site)}</b><span>${esc(TRACK.label)}${bp.meta.updated ? ` · ${esc(bp.meta.updated)}` : ""}</span></div>
    <nav class="seg" aria-label="View"><button data-view="map">Map</button><button data-view="flow">Flow</button><button data-view="brand">Brand</button><button data-view="roadmap">Roadmap</button><button data-view="plan">Build plan</button><button data-view="security">Security</button><button data-view="maintenance">Maintenance</button></nav>
    <span class="spacer"></span>
    <div class="overall" id="overall"></div>
    <select class="area" id="area" aria-label="Filter by area"><option value="all">Everything</option><option value="storefront">Storefront</option><option value="account">Account</option><option value="admin">Admin</option><option value="system">Data and automations</option></select>
    <input class="search" id="q" type="search" placeholder="Search…" aria-label="Search the blueprint">
    <button class="iconbtn" id="tg-right" aria-label="Show or hide details" title="Details  ]">${icon('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/>')}</button>
  </header>
  <div class="work">
    <aside class="panel left" id="outline" aria-label="Outline"></aside>
    <main class="stage" id="stage"></main>
    <aside class="panel right" id="details" aria-label="Details" aria-live="polite"></aside>
  </div>
</div>
${v.errors.length ? `<div style="position:fixed;bottom:12px;left:50%;transform:translateX(-50%);background:var(--bad);color:#fff;padding:8px 14px;border-radius:999px;font-size:13px">${v.errors.length} problem(s) in blueprint.json. Run blueprint.mjs validate.</div>` : ""}
<script>(${clientApp.toString()})(${json});</script>`;
  if (fragment) return body;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
</head>
<body>
${body}
</body>
</html>
`;
}
function esc(s) { return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

// ---------- security certificate ----------
function perUserTables(bp) {
  return bp.nodes.filter((n) => n.type === "table" && (bp.inn.get(n.id) || []).some((l) => ["reads", "writes"].includes(l.type) && bp.byId.get(l.from)?.area === "account"));
}
function moneyActions(bp) {
  return bp.nodes.filter((n) => n.type === "action" && (bp.out.get(n.id) || []).some((l) => (l.type === "writes" && /payment|refund|order|invoice|subscription/.test(l.to)) || (l.type === "uses" && /pay|bkash|stripe|sslcommerz/.test(l.to))));
}
// The tests the blueprint says must exist, by id, plus the categories every site must cover.
function requiredChecks(bp) {
  const ids = [
    ...bp.nodes.filter((n) => n.type === "action" && n.access === "staff").map((n) => `authz.${n.id}`),
    ...bp.nodes.filter((n) => n.type === "action" && n.access === "system").map((n) => `verify.${n.id}`),
    ...perUserTables(bp).map((n) => `idor.${n.id}`),
  ];
  const hasAccount = perUserTables(bp).length > 0 || bp.nodes.some((n) => n.area === "account");
  const categories = ["auth", "authorization", ...(hasAccount ? ["idor"] : []), "injection", "network", "secrets", "api", ...(moneyActions(bp).length ? ["payments"] : [])];
  return { ids, categories };
}
function readJsonIf(p) { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } }
function certify(bp, v, jsonPath, verifyOnly) {
  const dir = path.dirname(jsonPath);
  const resPath = path.join(dir, "security-results.json"), certPath = path.join(dir, "certificate.json");
  const res = readJsonIf(resPath);
  const hash = (s) => crypto.createHash("sha256").update(s).digest("hex");
  const canonical = (o) => JSON.stringify(o, Object.keys(o).sort());
  const bpHash = hash(fs.readFileSync(jsonPath, "utf8").replace(/\r\n/g, "\n"));
  if (verifyOnly) {
    const cert = readJsonIf(certPath);
    if (!cert) { console.log("No certificate.json. Run: blueprint.mjs certify <project>"); return 1; }
    if (!res) { console.log("✗ security-results.json is missing, so the certificate can't be checked."); return 2; }
    const fp = hash(bpHash + hash(JSON.stringify(res.checks.map((c) => canonical(c)))));
    const expired = Date.parse(cert.valid_until) < Date.now();
    if (fp !== cert.fingerprint) { console.log("✗ Fingerprint mismatch: the blueprint or the test results changed after the certificate was issued. Re-run the tests and certify again."); return 2; }
    console.log(expired ? `✗ Certificate expired on ${cert.valid_until.slice(0, 10)}. Re-run the tests and certify again.` : `✓ Certificate valid until ${cert.valid_until.slice(0, 10)} (fingerprint matches).`);
    return expired ? 2 : 0;
  }
  const problems = [];
  if (v.errors.length) problems.push(`blueprint.json has ${v.errors.length} validation error(s)`);
  const noPerm = problemIds(bp); if (noPerm.length) problems.push(`${noPerm.length} staff action(s) have no permission: ${noPerm.slice(0, 5).join(", ")}`);
  if (!res || !Array.isArray(res.checks)) problems.push(`no test results: write ${path.relative(process.cwd(), resPath)} (see references/attack-tests.md)`);
  const req = requiredChecks(bp);
  if (res && Array.isArray(res.checks)) {
    const byId = new Map(res.checks.map((c) => [c.id, c]));
    const missing = req.ids.filter((id) => !byId.has(id) || !["pass", "accepted"].includes(byId.get(id).status));
    if (missing.length) problems.push(`${missing.length} required test(s) not passing or not run: ${missing.slice(0, 6).join(", ")}${missing.length > 6 ? "…" : ""}`);
    const cats = new Set(res.checks.filter((c) => c.status === "pass").map((c) => c.category));
    const missCat = req.categories.filter((c) => !cats.has(c)); if (missCat.length) problems.push(`no passing tests in: ${missCat.join(", ")}`);
    const bad = res.checks.filter((c) => c.status === "fail" && ["critical", "high"].includes(c.severity)); if (bad.length) problems.push(`${bad.length} high/critical test(s) failing: ${bad.slice(0, 5).map((c) => c.id).join(", ")}`);
    const acc = res.checks.filter((c) => c.status === "accepted" && !c.accepted_by); if (acc.length) problems.push(`${acc.length} accepted risk(s) without "accepted_by" (who signed off)`);
  }
  if (problems.length) { console.log("Not certified. Fix these, re-run the tests, then certify again:"); problems.forEach((p) => console.log("  ✗ " + p)); return 2; }
  const now = new Date(), until = new Date(now.getTime() + 90 * 86400000);
  const fingerprint = hash(bpHash + hash(JSON.stringify(res.checks.map((c) => canonical(c)))));
  const cert = {
    site: bp.meta.site, issued_at: now.toISOString(), valid_until: until.toISOString(), nomsmin_version: NOMSMIN_VERSION,
    target: res.target || "", ran_at: res.ran_at || "", level: "passed",
    stats: { tests: res.checks.length, passed: res.checks.filter((c) => c.status === "pass").length, accepted: res.checks.filter((c) => c.status === "accepted").length, required: req.ids.length, categories: req.categories },
    fingerprint,
    statement: `${bp.meta.site} passed the Nomsmin security checklist: every required test from its blueprint was run, and no high or critical test failed.`,
    disclaimer: "This records that the site's own automated Nomsmin security checklist passed on the date shown. It is not an independent audit or penetration test, and it doesn't guarantee the site is free of vulnerabilities. Re-run the checks after significant changes and before it expires.",
  };
  fs.writeFileSync(certPath, JSON.stringify(cert, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "certificate.html"), certificateHtml(cert));
  fs.writeFileSync(path.join(dir, "security-badge.svg"), badgeSvg(cert));
  console.log(`✓ Certified until ${cert.valid_until.slice(0, 10)}. Wrote certificate.json, certificate.html and security-badge.svg in ${path.relative(process.cwd(), dir) || "."}.`);
  console.log(`  Fingerprint ${fingerprint}`);
  console.log(`  README badge: ![Nomsmin security checked](${path.relative(process.cwd(), path.join(dir, "security-badge.svg")).split(path.sep).join("/")})`);
  console.log("  Anyone can re-check it with: blueprint.mjs certify <project> --verify");
  return 0;
}
function certificateHtml(c) {
  const d = (s) => new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.site)} Security Certificate</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..700&family=DM+Mono&display=swap">
<style>:root{--bg:#f4f4f2;--paper:#fff;--ink:#1d1d1f;--muted:#6b6b6b;--line:#e6e6e3;--ok:#14995a}
@media (prefers-color-scheme:dark){:root{--bg:#141414;--paper:#1c1c1c;--ink:#ececec;--muted:#9a9a9a;--line:#2d2d2d;--ok:#3ccf87;color-scheme:dark}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 "DM Sans",system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px 16px}
.c{background:var(--paper);border:1px solid var(--line);border-radius:24px;max-width:720px;width:100%;padding:clamp(24px,5vw,48px);display:grid;gap:18px;box-shadow:0 10px 40px rgba(0,0,0,.08)}
.k{font:12px "DM Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}h1{margin:0;font-size:clamp(26px,5vw,38px);line-height:1.1;text-wrap:balance}
.seal{display:inline-flex;align-items:center;gap:10px;border:1.5px solid var(--ok);color:var(--ok);border-radius:999px;padding:6px 14px;font-weight:600;width:max-content}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}.g div{border:1px solid var(--line);border-radius:14px;padding:12px 14px}.g b{display:block;font-size:18px}
.m{font:12px "DM Mono",monospace;overflow-wrap:anywhere;color:var(--muted)}small{color:var(--muted)}</style></head>
<body><main class="c"><span class="k">Nomsmin security checklist</span><span class="seal">✓ Passed</span><h1>${esc(c.site)}</h1><p>${esc(c.statement)}</p>
<div class="g"><div><span class="k">Issued</span><b>${d(c.issued_at)}</b></div><div><span class="k">Valid until</span><b>${d(c.valid_until)}</b></div><div><span class="k">Tests</span><b>${c.stats.passed} passed</b><small>${c.stats.tests} total · ${c.stats.accepted} accepted risk</small></div><div><span class="k">Covers</span><b>${c.stats.categories.length} areas</b><small>${esc(c.stats.categories.join(", "))}</small></div></div>
${c.target ? `<p><span class="k">Tested target</span><br>${esc(c.target)}</p>` : ""}<p class="m">Fingerprint ${esc(c.fingerprint)} · Nomsmin ${esc(c.nomsmin_version)}</p>
<small>${esc(c.disclaimer)} Verify with <code>blueprint.mjs certify &lt;project&gt; --verify</code>.</small></main></body></html>
`;
}
function badgeSvg(c) {
  const right = `passed ${c.issued_at.slice(0, 7)}`, lw = 122, rw = 8 + right.length * 6.6, w = lw + rw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="Nomsmin security: ${right}"><title>Nomsmin security checklist: ${right} (valid until ${c.valid_until.slice(0, 10)})</title>
<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
<clipPath id="r"><rect width="${w}" height="20" rx="3" fill="#fff"/></clipPath><g clip-path="url(#r)"><rect width="${lw}" height="20" fill="#24292f"/><rect x="${lw}" width="${rw}" height="20" fill="#1f883d"/><rect width="${w}" height="20" fill="url(#s)"/></g>
<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="${lw / 2}" y="14">nomsmin security</text><text x="${lw + rw / 2}" y="14">${right}</text></g></svg>
`;
}

// ---------- main ----------
const v = validate(BP);
const docsDir = path.dirname(jsonPath);
const incidents = loadIncidents(docsDir);

if (IS_INIT) {
  const htmlFile = path.join(docsDir, "blueprint.html"), mdFile = path.join(docsDir, "blueprint.md");
  const initRoadmap = buildRoadmap(BP, { docsDir, phases: ACTIVE_PHASES, track: BP.meta.track });
  fs.writeFileSync(htmlFile, renderHtml(BP, v, { fragment: false, security: null, certificate: null, incidents, roadmap: initRoadmap }));
  fs.writeFileSync(path.join(docsDir, "roadmap.md"), renderRoadmapMd(initRoadmap, BP.meta.site));
  fs.writeFileSync(mdFile, renderMarkdown(BP, v));
  console.log(`✓ Validated (${BP.nodes.length} nodes, ${BP.links.length} links) and rendered blueprint.html, blueprint.md and roadmap.md`);
  console.log("  Next: open blueprint.html (Brand tab) to customize logo/colours, then run `blueprint.mjs scaffold <project>` for Phase 1.");
  process.exit(v.errors.length ? 1 : 0);
} else if (cmd === "validate") {
  console.log(`Blueprint: ${BP.meta.site} (${BP.nodes.length} nodes, ${BP.links.length} links)`);
  if (!v.errors.length && !v.warnings.length) console.log("✓ No problems found.");
  if (v.errors.length) { console.log(`\n${v.errors.length} error(s):`); v.errors.forEach((e) => console.log("  ✗ " + e)); }
  if (v.warnings.length) { console.log(`\n${v.warnings.length} warning(s):`); v.warnings.forEach((w) => console.log("  ! " + w)); }
  process.exit(v.errors.length ? 1 : 0);
} else if (cmd === "render") {
  const extra = { security: readJsonIf(path.join(docsDir, "security-results.json")), certificate: readJsonIf(path.join(docsDir, "certificate.json")), incidents,
    readiness: readJsonIf(path.join(docsDir, "readiness.json")), roadmap: buildRoadmap(BP, { docsDir, phases: ACTIVE_PHASES, track: BP.meta.track }) };
  if (opt("html-file")) { // write only the visual map, to an exact path (e.g. a GitHub Pages demo)
    const file = path.resolve(opt("html-file"));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, renderHtml(BP, v, { fragment: flag("fragment"), ...extra }));
    console.log(`Wrote ${file}`);
    process.exit(0);
  }
  const outDir = opt("out") ? path.resolve(opt("out")) : docsDir;
  fs.mkdirSync(outDir, { recursive: true });
  const htmlFile = path.join(outDir, "blueprint.html"), mdFile = path.join(outDir, "blueprint.md");
  fs.writeFileSync(htmlFile, renderHtml(BP, v, { fragment: flag("fragment"), ...extra }));
  fs.writeFileSync(mdFile, renderMarkdown(BP, v));
  console.log(`Wrote ${htmlFile}\nWrote ${mdFile}`);
  if (v.errors.length) console.log(`(${v.errors.length} validation error(s) are shown as a warning on the page. Run validate.)`);
} else if (cmd === "slice") {
  const phase = Number(opt("phase"));
  if (!Number.isInteger(phase) || phase < 0 || phase > MAX_PHASE) { console.error(`Give --phase 0-${MAX_PHASE}`); process.exit(1); }
  console.log(renderSlice(BP, phase));
} else if (cmd === "context") {
  const phase = Number(opt("phase"));
  if (!Number.isInteger(phase) || phase < 0 || phase > MAX_PHASE) { console.error(`Give --phase 0-${MAX_PHASE}`); process.exit(1); }
  console.log(renderContext(BP, projectDir, phase, ACTIVE_PHASES));
} else if (cmd === "impact") {
  const nodeId = rest.find((a) => !a.startsWith("--"));
  if (!nodeId) { console.error("Give a node id, e.g.: blueprint.mjs impact <project> action.order.refund"); process.exit(1); }
  const res = renderImpact(BP, nodeId, incidents);
  console.log(res.text);
  process.exit(res.ok ? 0 : 1);
} else if (cmd === "brief") {
  const brief = renderSessionBrief(BP, projectDir, docsDir, incidents, ACTIVE_PHASES);
  if (opt("out")) {
    const outFile = path.resolve(opt("out"));
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, brief);
    console.log(`Wrote ${outFile}`);
  } else {
    process.stdout.write(brief);
  }
} else if (cmd === "check") {
  const { text, report } = check(BP, projectDir, flag("update"));
  console.log(text);
  process.exit(report.missingPermissionCheck.length || report.builtButMissing.length || report.thinPageViolations.length ? 2 : 0);
} else if (cmd === "drift") {
  const checkResult = check(BP, projectDir, false);
  const driftRes = runDrift(BP, projectDir, checkResult, incidents);
  console.log(driftRes.text);
  process.exit(driftRes.hasErrors ? 2 : 0);
} else if (cmd === "theme-css") {
  const css = renderThemeCss(BP);
  if (opt("out")) {
    const outFile = path.resolve(opt("out"));
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, css);
    console.log(`Wrote ${outFile}`);
  } else {
    process.stdout.write(css);
  }
} else if (cmd === "scaffold") {
  const res = scaffoldProject(BP, projectDir, renderThemeCss, { dryRun: flag("dry-run"), force: flag("force") });
  console.log(res.text);
} else if (cmd === "scaffold-tests") {
  const kind = opt("kind") || "security";
  if (!["security", "features", "integration", "ai"].includes(kind)) { console.error("--kind is security, features, integration or ai"); process.exit(1); }
  const testCode = kind === "features" ? renderFeatureTests(BP) : kind === "integration" ? renderIntegrationTests(BP) : kind === "ai" ? renderAiTests(BP) : renderScaffoldTests(BP, requiredChecks);
  if (opt("out")) {
    const outFile = path.resolve(opt("out"));
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, testCode);
    console.log(`Wrote ${outFile}`);
  } else {
    process.stdout.write(testCode);
  }
} else if (cmd === "ingest-results") {
  const reportFile = rest.find((a) => !a.startsWith("--"));
  if (!reportFile) { console.error("Usage: blueprint.mjs ingest-results <project-dir> <vitest-or-playwright.json> [--target <url>]"); process.exit(1); }
  const kind = ["integration", "ai"].includes(opt("kind")) ? "features" : opt("kind") || "";
  if (kind && !["security", "features"].includes(kind)) { console.error("--kind is security or features (integration and ai tests count as features)"); process.exit(1); }
  const res = ingestTestResults(projectDir, docsDir, path.resolve(reportFile), { targetUrl: opt("target") || "", kind });
  console.log(`✓ Ingested ${res.total} ${res.kind === "features" ? "feature" : "security"} test result(s) (${res.passed} passed, ${res.failed} failed${res.gitSha ? `, commit ${res.gitSha}` : ""}; ${res.kept} earlier result(s) kept) → ${path.relative(process.cwd(), res.outPath)}`);
} else if (cmd === "ingest-perf") {
  const reportFile = rest.find((a) => !a.startsWith("--") && a !== opt("page"));
  if (!reportFile) { console.error("Usage: blueprint.mjs ingest-perf <project-dir> <lighthouse.json | load-test.json> [--page <name>]"); process.exit(1); }
  try {
    const res = ingestPerf(docsDir, path.resolve(reportFile), { page: opt("page") || "" });
    if (res.kind === "load") console.log(`✓ Load test for ${res.entry.url}: p95 ${res.entry.p95_ms} ms, ${Math.round(res.entry.error_rate * 1000) / 10}% errors at ${res.entry.concurrency} users at once → ${path.relative(process.cwd(), res.outPath)}`);
    else { const m = res.entry.metrics; console.log(`✓ Lighthouse for ${res.entry.page}: LCP ${m.lcp_ms} ms, CLS ${m.cls}, TBT ${m.tbt_ms} ms, JS ${m.js_kb} KB, score ${m.score} → ${path.relative(process.cwd(), res.outPath)}`); }
  } catch (e) { console.error(e.message); process.exit(1); }
} else if (cmd === "readiness") {
  const scanScript = path.join(path.dirname(fileURLToPath(import.meta.url)), "scan-project.mjs");
  const r = spawnSync(process.execPath, [scanScript, projectDir], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  let scan = null; try { scan = JSON.parse(r.stdout); } catch {}
  if (!scan) { console.error("scan-project.mjs failed:\n" + (r.stderr || r.stdout)); process.exit(1); }
  const rep = buildReadiness(scan, docsDir);
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(path.join(docsDir, "readiness.json"), JSON.stringify(rep, null, 2) + "\n");
  if (flag("md")) process.stdout.write(readinessMarkdown(rep, BP.meta.site));
  else { console.log(`Launch readiness: ${rep.score}/100 (${rep.light})${rep.no_code ? " (no app code yet: only recorded results count)" : ""}`); for (const a of rep.areas) console.log(`  ${a.light === "green" ? "✓" : a.light === "red" ? "✗" : "!"} ${a.label}: ${a.score} (${a.open} open)`); console.log(`Wrote ${path.relative(process.cwd(), path.join(docsDir, "readiness.json"))}. Add --md for the full list.`); }
} else if (cmd === "roadmap") {
  const rm = buildRoadmap(BP, { docsDir, phases: ACTIVE_PHASES, track: BP.meta.track });
  const outFile = opt("out") ? path.resolve(opt("out")) : path.join(docsDir, "roadmap.md");
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, renderRoadmapMd(rm, BP.meta.site));
  const next = rm.steps.find((s) => s.id === rm.next);
  console.log(`✓ Roadmap: ${rm.progress.done} of ${rm.progress.total} launch steps done (${rm.progress.pct}%).${next ? ` Next: ${next.title}.` : ""}\nWrote ${path.relative(process.cwd(), outFile)}`);
} else if (cmd === "incident") {
  if (subCmd === "add") {
    const { entry, outPath } = addIncident(BP, docsDir, {
      node: opt("node"), who: opt("who"), what: opt("what"), route: opt("route"),
      cause: opt("cause"), severity: opt("severity") || "high", nextStep: opt("next"),
    });
    console.log(`✓ Logged ${entry.id} (${entry.severity}) in ${path.relative(process.cwd(), outPath)}\n  ${entry.summary}`);
  } else if (subCmd === "resolve") {
    const id = rest.find((a) => !a.startsWith("--"));
    if (!id) { console.error("Usage: blueprint.mjs incident resolve <project-dir> <INC-01> --fix '...' [--commit sha] [--lesson '...']"); process.exit(1); }
    const res = resolveIncident(BP, docsDir, id, { fix: opt("fix"), commit: opt("commit"), lesson: opt("lesson") });
    if (!res.ok) { console.error(res.message); process.exit(1); }
    console.log(`✓ Resolved ${res.entry.id}: ${res.entry.fix}${res.entry.lesson ? "\n  Lesson saved to docs/nomsmin/lessons.md" : ""}`);
  } else if (subCmd === "list") {
    if (!incidents.length) console.log("✓ No maintenance incidents recorded.");
    else {
      console.log(`# Maintenance Console: ${BP.meta.site} (${incidents.filter((i) => i.status !== "fixed").length} open, ${incidents.filter((i) => i.status === "fixed").length} fixed)\n`);
      for (const i of incidents) console.log(`- **${i.id}** [${i.status} · ${i.severity}] ${i.summary}${i.fix ? `\n  Fix: ${i.fix}${i.commit ? ` (${i.commit})` : ""}` : ""}`);
    }
  } else {
    console.error("Usage: blueprint.mjs incident <add|resolve|list> <project-dir> [flags]");
    process.exit(1);
  }
} else if (cmd === "gate") {
  const checkResult = check(BP, projectDir, false);
  const driftRes = runDrift(BP, projectDir, checkResult, incidents);
  const gateRes = runReleaseGate(BP, v, projectDir, docsDir, driftRes, { certified: flag("certified"), launch: flag("launch"), extraFailures: readinessGateFailures(docsDir, { launch: flag("launch") }) });
  console.log(gateRes.text);
  process.exit(gateRes.ok ? 0 : 2);
} else if (cmd === "ai-tools") {
  if (v.errors.length) { console.error(`Fix the blueprint first:\n${v.errors.map((e) => "  ✗ " + e).join("\n")}`); process.exit(1); }
  const m = aiToolsManifest(BP, BP.meta.ai_box, NOMSMIN_VERSION);
  const outFile = path.join(docsDir, "ai-tools.json");
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(m, null, 2) + "\n");
  console.log(`✓ AI box: ${m.tools.length} tool(s)${m.settings.enabled ? "" : " (ai_box is off: set \"ai_box\": { \"enabled\": true } to build it)"}, ${m.blocked.length} blocked.`);
  for (const t of m.tools) console.log(`  ${t.confirm === "typed" ? "⌨" : t.confirm === "preview" ? "◐" : "○"} ${t.name.padEnd(28)} needs ${t.permissions.join(", ")}${t.writes.length ? ` · changes ${t.writes.join(", ")}` : " · read only"}`);
  for (const b of m.blocked) console.log(`  ✗ ${b.action}: never (${b.why})`);
  console.log(`Wrote ${path.relative(process.cwd(), outFile)}`);
} else if (cmd === "tests") {
  console.log(renderTestChecklist(BP));
} else if (cmd === "certify") {
  process.exit(certify(BP, v, jsonPath, flag("verify")));
} else {
  usage();
}
