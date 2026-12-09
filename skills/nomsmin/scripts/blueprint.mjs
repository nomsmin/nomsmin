#!/usr/bin/env node
// Nomsmin blueprint tool. Node 18+, no dependencies.
//
//   node blueprint.mjs validate <project-dir | blueprint.json>
//   node blueprint.mjs render   <project-dir | blueprint.json> [--out <dir>] [--html-file <path>] [--fragment]
//   node blueprint.mjs slice    <project-dir | blueprint.json> --phase <0-9>
//   node blueprint.mjs check    <project-dir> [--update]
//   node blueprint.mjs tests    <project-dir | blueprint.json>
//
// The blueprint lives at <project>/docs/nomsmin/blueprint.json (see references/blueprint.md).
// render writes blueprint.html (interactive visual map, works offline) and blueprint.md
// (readable version that Graphify also ingests) next to the JSON.

import fs from "node:fs";
import path from "node:path";

const [cmd, target, ...rest] = process.argv.slice(2);
const opt = (name) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : undefined; };
const flag = (name) => rest.includes(`--${name}`);
const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };

const PHASES = ["Plan", "Foundation", "Auth and roles", "Admin shell", "Products and orders", "Payments", "Website content", "Customer side", "Launch check", "Add-ons"];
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
  console.log("Usage: node blueprint.mjs <validate|render|slice|check|tests> <project-dir|blueprint.json> [--phase N] [--update] [--out dir] [--fragment]");
  process.exit(code);
}
if (!cmd || !target || ["-h", "--help"].includes(cmd)) usage(cmd ? 0 : 1);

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
  return { meta: { site: bp.site || "Untitled site", updated: bp.updated || "", description: bp.description || "", brand: bp.brand || null }, nodes, links, byId, out, inn };
}
const BP = normalise(raw);

// ---------- brand contrast ----------
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
function luminance(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
// pairs: [foreground key, background key, minimum ratio, plain-words name]
const BRAND_PAIRS = [["text", "background", 4.5, "body text"], ["muted", "background", 4.5, "secondary text"], ["primary", "background", 3, "primary colour (links, buttons, focus)"], ["accent", "background", 3, "accent colour"]];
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
      const onPrimary = contrast("#ffffff", palette.primary) >= contrast("#111111", palette.primary) ? "#ffffff" : "#111111";
      const ratio = contrast(onPrimary, palette.primary);
      rows.push({ theme: themeName, name: `button text on primary (${onPrimary === "#ffffff" ? "white" : "near-black"})`, fg: onPrimary, bg: palette.primary, ratio, min: 4.5, ok: ratio >= 4.5 });
    }
  }
  return rows;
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
    if (n.phase !== undefined && !(Number.isInteger(n.phase) && n.phase >= 0 && n.phase <= 9)) errors.push(`${n.id}: phase must be a whole number 0-9`);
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
  for (const r of brandChecks(bp.meta.brand)) {
    if (r.bad) errors.push(`brand (${r.theme}): "${r.fg}" or "${r.bg}" isn't a #hex colour`);
    else if (!r.ok) warnings.push(`brand (${r.theme}): ${r.name} is ${r.ratio.toFixed(2)}:1 on its background, needs ${r.min}:1 (${r.fg} on ${r.bg})`);
  }
  return { errors, warnings };
}

// staff actions with no permission, used to paint problems red in the visual map
function problemIds(bp) {
  return bp.nodes.filter((n) => n.type === "action" && n.access === "staff" && !(bp.out.get(n.id) || []).some((l) => l.type === "requires")).map((n) => n.id);
}

// ---------- pretty JSON writer (one node / link per line keeps diffs readable) ----------
function writeBlueprint(file, bp) {
  const keyOrder = ["id", "type", "label", "area", "access", "route", "parent", "file", "symbol", "phase", "status", "verify", "about"];
  const nodeLine = (n) => {
    const o = {};
    for (const k of keyOrder) if (n[k] !== undefined) o[k] = n[k];
    for (const k of Object.keys(n)) if (!(k in o)) o[k] = n[k];
    return "    " + JSON.stringify(o);
  };
  const text = [
    "{",
    `  "nomsmin_blueprint": 1,`,
    `  "site": ${JSON.stringify(raw.site || "")},`,
    `  "updated": ${JSON.stringify(new Date().toISOString().slice(0, 10))},`,
    ...(raw.description ? [`  "description": ${JSON.stringify(raw.description)},`] : []),
    `  "nodes": [`,
    raw.nodes.map(nodeLine).join(",\n"),
    "  ],",
    `  "links": [`,
    raw.links.map((l) => "    " + JSON.stringify(Array.isArray(l) ? l : [l.from, l.type, l.to])).join(",\n"),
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
    L.push("## Brand", "");
    if (brand.fonts) L.push(`- Fonts: display **${brand.fonts.display || "?"}**, body **${brand.fonts.body || "?"}**`);
    if (brand.mode) L.push(`- Theme mode: ${brand.mode}`);
    L.push("", "| Theme | Pair | Colours | Contrast | Needs |", "| --- | --- | --- | --- | --- |");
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
      if (n.phase !== undefined) facts.push(`phase ${n.phase} (${PHASES[n.phase]})`);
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
  const L = [`# Phase ${phase}: ${PHASES[phase]} (build brief for ${bp.meta.site})`, ""];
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
function findPageFiles(dir) {
  const found = [];
  const roots = ["src/app", "app"].map((r) => path.join(dir, r)).filter(exists);
  const walk = (d) => {
    let entries = [];
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) { if (!["node_modules", ".next", "api"].includes(e.name)) walk(full); }
      else if (/^page\.(tsx|jsx|ts|js|mdx)$/.test(e.name)) found.push(path.relative(dir, full).split(path.sep).join("/"));
    }
  };
  roots.forEach(walk);
  return found;
}
function check(bp, dir, update) {
  const report = { markBuilt: [], missingPermissionCheck: [], builtButMissing: [], unplannedPages: [], plannedMissing: 0 };
  const read = (f) => { try { return fs.readFileSync(path.join(dir, f), "utf8"); } catch { return null; } };
  for (const n of bp.nodes) {
    if (!n.file || !["page", "action", "section"].includes(n.type)) continue;
    const text = read(n.file);
    if (text === null) {
      if (n.status === "built" || n.status === "tested") report.builtButMissing.push(n);
      else report.plannedMissing++;
      continue;
    }
    const symbolOk = !n.symbol || text.includes(n.symbol);
    const perms = n.type === "action" ? outOf(bp, n.id, "requires").map((p) => lbl(bp, p)) : [];
    const missingPerms = perms.filter((p) => !text.includes(p));
    if (n.type === "action" && n.access === "staff" && missingPerms.length) report.missingPermissionCheck.push({ n, missingPerms });
    if ((n.status === "planned" || n.status === "building") && symbolOk && !missingPerms.length) report.markBuilt.push(n);
  }
  const plannedFiles = new Set(bp.nodes.filter((n) => n.type === "page" && n.file).map((n) => n.file));
  const plannedRoutes = new Set(bp.nodes.filter((n) => n.type === "page" && n.route).map((n) => n.route));
  for (const f of findPageFiles(dir)) {
    if (plannedFiles.has(f) || plannedRoutes.has(routeFromFile(f))) continue;
    report.unplannedPages.push(`${f} (${routeFromFile(f)})`);
  }
  if (update && report.markBuilt.length) {
    const ids = new Set(report.markBuilt.map((n) => n.id));
    for (const n of raw.nodes) if (ids.has(n.id)) n.status = "built";
    writeBlueprint(jsonPath, raw);
  }
  const L = [`# Blueprint check: ${bp.meta.site}`, ""];
  L.push(`- ${report.markBuilt.length} item(s) ${update ? "marked" : "can be marked"} built (file exists${report.markBuilt.some((n) => n.type === "action") ? ", permission strings found" : ""})${report.markBuilt.length ? ": " + report.markBuilt.map((n) => n.label).join(", ") : ""}`);
  L.push(`- ${report.plannedMissing} planned file(s) don't exist yet`);
  if (report.missingPermissionCheck.length) {
    L.push("", "## ⚠️ Staff actions whose file never mentions their permission (likely missing server-side check)");
    for (const { n, missingPerms } of report.missingPermissionCheck) L.push(`- ${n.label} → \`${n.file}\` should check \`${missingPerms.join("`, `")}\``);
  }
  if (report.builtButMissing.length) {
    L.push("", "## Marked built/tested but the file is missing");
    for (const n of report.builtButMissing) L.push(`- ${n.label} → \`${n.file}\``);
  }
  if (report.unplannedPages.length) {
    L.push("", "## Pages in the code that aren't on the map (add them to blueprint.json)");
    for (const p of report.unplannedPages) L.push(`- ${p}`);
  }
  L.push("", "Note: file checks are hints. Several actions often share one file; add a `symbol` (function name) to an action for a precise check.");
  if (update) L.push("", "Re-run `render` to refresh blueprint.html and blueprint.md.");
  return { text: L.join("\n"), report };
}

// ---------- test checklist (attack suite, generated from the blueprint) ----------
function renderTestChecklist(bp) {
  const L = [`# Attack and API test checklist: ${bp.meta.site}`, "", "Generated from blueprint.json. Write real tests for each (see references/attack-tests.md). Run against your own staging deployment.", ""];
  const staffActions = bp.nodes.filter((n) => n.type === "action" && n.access === "staff");
  const systemActions = bp.nodes.filter((n) => n.type === "action" && n.access === "system");
  const gatedPages = bp.nodes.filter((n) => n.type === "page" && (n.access === "staff" || n.access === "user"));
  const perUser = bp.nodes.filter((n) => n.type === "table" && (bp.inn.get(n.id) || []).some((l) => ["reads", "writes"].includes(l.type) && byIdArea(bp, l.from) === "account"));
  const moneyActions = bp.nodes.filter((n) => n.type === "action" && (bp.out.get(n.id) || []).some((l) => l.type === "uses" && bp.byId.get(l.to)?.type === "service") || (bp.out.get(n.id) || []).some((l) => /payment|refund|order/.test(l.to)));

  L.push("## Authorization: permission required (server-side, called directly)");
  for (const n of staffActions) L.push(`- [ ] ${n.label}: a user without \`${outOf(bp, n.id, "requires").map((p) => lbl(bp, p)).join("`/`") || "(no permission set!)"}\` calling it directly gets 403 — \`${n.file || "?"}\``);
  L.push("", "## Authorization: pages reject the wrong viewer");
  for (const n of gatedPages) L.push(`- [ ] ${n.label} (${n.route || "?"}): a ${n.access === "staff" ? "signed-out user and a client" : "signed-out user"} is rejected on the server`);
  L.push("", "## IDOR: one user can't reach another's data");
  for (const n of perUser) L.push(`- [ ] ${n.label}: user A cannot read or change user B's row by changing an id`);
  if (!perUser.length) L.push("- [ ] (no per-user tables detected; still check every id-in-URL resource by hand)");
  L.push("", "## System endpoints (webhooks, callbacks): verified and idempotent");
  for (const n of systemActions) L.push(`- [ ] ${n.label}: forged request rejected; same event twice changes state once; out-of-order handled — trust: ${n.verify ? "" : "(MISSING verify!)"} ${n.verify || ""}`);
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
/* Layout: a drafting table. One sheet of grid paper, three ways of looking: site map, connections, build plan. */
:root {
  --paper: #eef1f5; --sheet: #ffffff; --ink: #172130; --muted: #5a6577; --line: #d5dbe4; --grid: rgba(43, 86, 160, 0.07);
  --accent: #2c56c9; --focus: #2c56c9;
  --t-page: #2f55d4; --t-section: #0d8487; --t-action: #b85f00; --t-permission: #c0334a; --t-table: #4a6b23;
  --t-event: #7646c4; --t-effect: #2479b0;
  --ok: #2d8650; --warn: #b7791f; --bad: #c0334a; --planned: #8a94a6;
  --font-display: "Archivo", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-body: "Archivo", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --paper: #0d141d; --sheet: #151f2b; --ink: #e4e9f1; --muted: #98a3b4; --line: #283445; --grid: rgba(130, 165, 230, 0.07);
  --accent: #82a0ff; --focus: #82a0ff;
  --t-page: #7f9cff; --t-section: #3fc2c4; --t-action: #f0a24a; --t-permission: #ff7b8d; --t-table: #9ccc65;
  --t-event: #b693ff; --t-effect: #5cb8f0; --ok: #5cc98a; --warn: #e3b049; --bad: #ff7b8d; --planned: #7d889a; color-scheme: dark; } }
:root[data-theme="dark"] {
  --paper: #0d141d; --sheet: #151f2b; --ink: #e4e9f1; --muted: #98a3b4; --line: #283445; --grid: rgba(130, 165, 230, 0.07);
  --accent: #82a0ff; --focus: #82a0ff;
  --t-page: #7f9cff; --t-section: #3fc2c4; --t-action: #f0a24a; --t-permission: #ff7b8d; --t-table: #9ccc65;
  --t-event: #b693ff; --t-effect: #5cb8f0; --ok: #5cc98a; --warn: #e3b049; --bad: #ff7b8d; --planned: #7d889a; color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 14px/1.5 var(--font-body);
  background-image: linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 24px 24px; }
body::before { content: ""; position: fixed; inset: 0 0 auto; height: env(safe-area-inset-top, 0px); z-index: 10; background: var(--paper); }
.wrap { max-width: 1320px; margin: 0 auto; padding-block: 20px 48px;
  padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }
h1, h2, h3 { font-family: var(--font-display); text-wrap: balance; margin: 0; }
h1 { font-size: clamp(24px, 4vw, 34px); font-stretch: 112%; font-weight: 700; letter-spacing: -0.01em; }
.eyebrow { font: 500 11px/1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); }
.lede { color: var(--muted); max-width: 68ch; margin: 6px 0 0; }
header.top { display: grid; gap: 14px; margin-bottom: 18px; }
.stats { display: flex; flex-wrap: wrap; gap: 8px 22px; font-variant-numeric: tabular-nums; }
.stat b { font: 600 20px/1 var(--font-display); display: block; }
.stat span { color: var(--muted); font-size: 12px; }
.progress { display: grid; gap: 6px; max-width: 560px; }
.bar { display: flex; height: 10px; border-radius: 99px; overflow: hidden; background: var(--line); }
.bar i { display: block; height: 100%; }
.keys { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 5px; vertical-align: -1px; }
.toolbar { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
  padding: 10px 0; background: color-mix(in srgb, var(--paper) 92%, transparent); backdrop-filter: blur(6px); border-bottom: 1px solid var(--line); margin-bottom: 18px; }
.tabs, .chips { display: flex; gap: 4px; overflow-x: auto; max-width: 100%; }
.tab, .chip { font: 500 13px/1 var(--font-body); border: 1px solid var(--line); background: var(--sheet); color: var(--ink);
  padding: 8px 12px; border-radius: 8px; cursor: pointer; white-space: nowrap; }
.tab[aria-selected="true"] { background: var(--ink); color: var(--sheet); border-color: var(--ink); }
.chip[aria-pressed="true"] { border-color: var(--accent); color: var(--accent); background: color-mix(in srgb, var(--accent) 10%, var(--sheet)); }
.search { flex: 1 1 180px; min-width: 0; font: 14px var(--font-body); padding: 8px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--sheet); color: var(--ink); }
button:focus-visible, input:focus-visible, .node:focus-visible, .card:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
.areas { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 18px; align-items: start; }
.area h2 { font-size: 15px; font-stretch: 110%; display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; }
.area h2 small { font: 400 12px var(--font-mono); color: var(--muted); }
.tree { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.tree .tree { margin: 8px 0 0 14px; padding-left: 12px; border-left: 1.5px dashed var(--line); }
.card { display: grid; gap: 4px; width: 100%; text-align: left; background: var(--sheet); color: var(--ink); border: 1px solid var(--line);
  border-radius: 10px; padding: 10px 12px; cursor: pointer; font: inherit; }
.card:hover { border-color: var(--t-page); }
.card.is-selected { border-color: var(--t-page); box-shadow: 0 0 0 2px color-mix(in srgb, var(--t-page) 30%, transparent); }
.card.planned { border-style: dashed; }
.card .row { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; min-width: 0; }
.card strong { font: 600 14px var(--font-display); }
.route { font: 12px var(--font-mono); color: var(--muted); overflow-wrap: anywhere; }
.card p { margin: 0; color: var(--muted); font-size: 13px; }
.meta { display: flex; flex-wrap: wrap; gap: 6px; font-size: 12px; color: var(--muted); }
.pill { font: 500 11px/1 var(--font-mono); padding: 4px 7px; border-radius: 99px; border: 1px solid currentColor; white-space: nowrap; }
.s-planned { color: var(--planned); } .s-building { color: var(--warn); } .s-built { color: var(--accent); } .s-tested { color: var(--ok); }
.lock { color: var(--t-permission); }
.graph-wrap { overflow: auto; border: 1px solid var(--line); border-radius: 12px; background: var(--sheet); max-height: 78vh; }
.legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 12px; color: var(--muted); margin-bottom: 10px; }
.hint { font-size: 13px; color: var(--muted); margin: 0 0 10px; }
svg text { font-family: var(--font-body); }
.colhead { font: 500 11px var(--font-mono); text-transform: uppercase; letter-spacing: 0.1em; fill: var(--muted); }
.node { cursor: pointer; }
.node rect.box { fill: var(--sheet); stroke-width: 1.5; }
.node text { font-size: 12px; fill: var(--ink); }
.node.planned rect.box { stroke-dasharray: 4 3; }
.node.problem rect.box { stroke: var(--bad) !important; stroke-width: 2.5; }
.edge { fill: none; stroke-width: 1.2; opacity: 0.32; }
.dim { opacity: 0.12 !important; }
.edge.hot { opacity: 0.95; stroke-width: 2; }
.phases { display: grid; gap: 12px; }
.phase { background: var(--sheet); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; display: grid; gap: 10px; }
.phase header { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; align-items: baseline; }
.phase h3 { font-size: 16px; font-stretch: 108%; }
.phase .bar { max-width: 320px; flex: 1 1 160px; }
.groups { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px 18px; }
.group h4 { margin: 0 0 6px; font: 500 11px var(--font-mono); text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); }
.items { display: flex; flex-wrap: wrap; gap: 6px; }
.item { font: 13px var(--font-body); border: 1px solid var(--line); background: transparent; color: var(--ink); border-radius: 7px; padding: 4px 8px; cursor: pointer; }
.item.tested { border-color: var(--ok); } .item.built { border-color: var(--accent); } .item.building { border-color: var(--warn); } .item.planned { border-style: dashed; color: var(--muted); }
aside.detail { position: fixed; z-index: 20; background: var(--sheet); border: 1px solid var(--line); box-shadow: 0 18px 50px rgba(10, 20, 40, 0.22);
  right: calc(16px + env(safe-area-inset-right, 0px)); top: calc(16px + env(safe-area-inset-top, 0px)); bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  width: min(380px, calc(100vw - 32px)); border-radius: 14px; padding: 18px; overflow: auto; display: grid; gap: 12px; align-content: start; }
@media (max-width: 720px) {
  aside.detail { left: 0; right: 0; top: auto; bottom: 0; width: auto; max-height: 62vh; border-radius: 14px 14px 0 0;
    padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px));
    padding-bottom: calc(18px + env(safe-area-inset-bottom, 0px)); }
}
.detail .close { justify-self: end; margin-bottom: -30px; }
.detail h2 { font-size: 20px; font-stretch: 108%; padding-right: 60px; }
.detail .type { font: 500 11px var(--font-mono); text-transform: uppercase; letter-spacing: 0.1em; }
.story { display: grid; gap: 8px; }
.story p { margin: 0; }
.story .k { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; font-family: var(--font-mono); display: block; }
.ref { font: inherit; border: 0; padding: 0 1px; background: none; color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
.warnbox { border: 1px solid var(--bad); color: var(--bad); border-radius: 8px; padding: 8px 10px; font-size: 13px; }
.btn { font: 500 13px var(--font-body); border: 1px solid var(--line); background: var(--sheet); color: var(--ink); padding: 8px 12px; border-radius: 8px; cursor: pointer; }
.brand { display: grid; gap: 10px; background: var(--sheet); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; max-width: 820px; }
.brand-row { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; }
.brand-row .eyebrow { min-width: 44px; }
.swatch { display: flex; gap: 8px; align-items: center; font: 12px var(--font-mono); color: var(--muted); }
.swatch i { width: 26px; height: 26px; border-radius: 7px; border: 1px solid var(--line); display: block; }
.brand-fonts { font-size: 13px; color: var(--muted); }
.brand-fonts b { color: var(--ink); font-weight: 600; }
.ratio-bad { color: var(--bad); font-weight: 600; }
footer.note { margin-top: 28px; color: var(--muted); font-size: 12px; }
@media (prefers-reduced-motion: no-preference) { .card, .tab, .chip, .edge, .node { transition: opacity .15s, border-color .15s, background-color .15s; } }
`;

// Runs in the browser. Embedded via Function.prototype.toString, so it must be self-contained.
function clientApp(BP) {
  const PH = ["Plan", "Foundation", "Auth and roles", "Admin shell", "Products and orders", "Payments", "Website content", "Customer side", "Launch check", "Add-ons"];
  const TY = { page: [0, "Page", "Pages"], section: [1, "Section", "On the page"], action: [2, "Action", "What people do"], permission: [3, "Permission", "Who's allowed"],
    table: [4, "Data table", "Data"], event: [5, "Event", "Then"], email: [6, "Email", "What happens next"], job: [6, "Background job", "What happens next"], service: [6, "Outside service", "What happens next"] };
  const COLOR = { page: "var(--t-page)", section: "var(--t-section)", action: "var(--t-action)", permission: "var(--t-permission)", table: "var(--t-table)", event: "var(--t-event)", email: "var(--t-effect)", job: "var(--t-effect)", service: "var(--t-effect)" };
  const ACCESS = { public: "Anyone", user: "Signed-in customers", staff: "Staff with permission", system: "The system (no person)" };
  const AREA_NAME = { storefront: "Storefront", account: "Customer account", admin: "Admin panel", system: "Behind the scenes" };
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const byId = new Map(BP.nodes.map((n) => [n.id, n]));
  const out = new Map(), inn = new Map();
  BP.nodes.forEach((n) => { out.set(n.id, []); inn.set(n.id, []); });
  BP.links.forEach((l) => { if (out.has(l.from) && inn.has(l.to)) { out.get(l.from).push(l); inn.get(l.to).push(l); } });
  const outs = (id, t) => out.get(id).filter((l) => l.type === t).map((l) => byId.get(l.to));
  const ins = (id, t) => inn.get(id).filter((l) => l.type === t).map((l) => byId.get(l.from));
  const problems = new Set(BP.problems || []);
  const state = { area: "all", q: "", selected: null, view: "sitemap" };

  // ----- header -----
  const count = (t) => BP.nodes.filter((n) => n.type === t).length;
  const st = { tested: 0, built: 0, building: 0, planned: 0 };
  BP.nodes.forEach((n) => { st[n.status] = (st[n.status] || 0) + 1; });
  const total = BP.nodes.length || 1;
  const SC = { tested: "var(--ok)", built: "var(--accent)", building: "var(--warn)", planned: "var(--planned)" };
  $("#stats").innerHTML = [["page", "pages"], ["action", "actions"], ["permission", "permissions"], ["table", "data tables"], ["event", "events"]]
    .map(([t, w]) => `<div class="stat"><b>${count(t)}</b><span>${w}</span></div>`).join("");
  $("#bar").innerHTML = ["tested", "built", "building", "planned"].map((s) => `<i style="width:${(st[s] / total) * 100}%;background:${SC[s]}" title="${s}: ${st[s]}"></i>`).join("");
  $("#keys").innerHTML = ["tested", "built", "building", "planned"].map((s) => `<span><i class="dot" style="background:${SC[s]}"></i>${st[s]} ${s}</span>`).join("");
  $("#legend").innerHTML = Object.entries({ page: "Page", section: "Section", action: "Action", permission: "Permission", table: "Data", event: "Event", email: "Email / job / service" })
    .map(([t, w]) => `<span><i class="dot" style="background:${COLOR[t]}"></i>${w}</span>`).join("") + `<span>Dashed = planned</span><span style="color:var(--bad)">Red = staff action with no permission</span>`;

  const matches = (n) => !state.q || (n.label + " " + (n.route || "") + " " + n.id + " " + (n.about || "")).toLowerCase().includes(state.q);
  const inArea = (n) => state.area === "all" || n.area === state.area;
  const pill = (s) => `<span class="pill s-${s}">${s}</span>`;
  const ref = (n) => n ? `<button class="ref" data-id="${esc(n.id)}">${esc(n.label)}</button>` : "";
  const list = (arr) => arr.filter(Boolean).map(ref).join(", ");

  // ----- site map -----
  function renderSitemap() {
    const pages = BP.nodes.filter((n) => n.type === "page");
    const kids = new Map();
    pages.forEach((p) => { const k = p.parent && byId.has(p.parent) ? p.parent : "_root_" + p.area; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(p); });
    kids.forEach((arr) => arr.sort((a, b) => (a.route || "").localeCompare(b.route || "")));
    const card = (p) => {
      const sec = outs(p.id, "shows").length, act = outs(p.id, "calls").length + outs(p.id, "shows").reduce((a, s) => a + outs(s.id, "calls").length, 0);
      const perms = outs(p.id, "requires").map((x) => x.label);
      const anyMatch = (x) => matches(x) || (kids.get(x.id) || []).some(anyMatch);
      const children = (kids.get(p.id) || []).map(card).join("");
      return `<li${anyMatch(p) ? "" : " hidden"}><button class="card ${p.status}${state.selected === p.id ? " is-selected" : ""}" data-id="${esc(p.id)}">
        <span class="row"><strong>${esc(p.label)}</strong>${pill(p.status)}</span>
        <span class="route">${esc(p.route || "")}</span>
        ${p.about ? `<p>${esc(p.about)}</p>` : ""}
        <span class="meta"><span>${sec} section${sec === 1 ? "" : "s"} · ${act} action${act === 1 ? "" : "s"}</span>${perms.length ? `<span class="lock">🔒 ${esc(perms.join(", "))}</span>` : ""}${p.phase !== undefined ? `<span>phase ${p.phase}</span>` : ""}</span>
      </button>${children ? `<ul class="tree">${children}</ul>` : ""}</li>`;
    };
    const areas = ["storefront", "account", "admin"].filter((a) => pages.some((p) => p.area === a) && (state.area === "all" || state.area === a));
    $("#view-sitemap").innerHTML = `<div class="areas">${areas.map((a) => {
      const roots = [...(kids.get("_root_" + a) || [])];
      pages.filter((p) => p.area === a && p.parent && byId.get(p.parent)?.area !== a).forEach((p) => roots.push(p));
      return `<section class="area"><h2>${AREA_NAME[a]} <small>${pages.filter((p) => p.area === a).length} pages</small></h2><ul class="tree">${roots.map(card).join("")}</ul></section>`;
    }).join("")}</div>`;
  }

  // ----- connections graph -----
  const W = 178, H = 34, GY = 10, GX = 70, TOP = 44, PADX = 16;
  function graphNodes() {
    if (state.area === "all") return BP.nodes.slice();
    const base = new Set(BP.nodes.filter((n) => n.area === state.area).map((n) => n.id));
    const add = new Set(base);
    BP.links.forEach((l) => {
      if (l.type === "links") return;
      if (base.has(l.from) && byId.get(l.to)?.area === "system") add.add(l.to);
      if (base.has(l.to) && byId.get(l.from)?.area === "system") add.add(l.from);
    });
    for (let i = 0; i < 2; i++) BP.links.forEach((l) => { if (add.has(l.from) && ["triggers", "uses"].includes(l.type)) add.add(l.to); });
    return BP.nodes.filter((n) => add.has(n.id));
  }
  function chain(id) {
    const hot = new Set([id]), edges = new Set();
    const walk = (start, dir) => {
      const stack = [start];
      while (stack.length) {
        const cur = stack.pop();
        const ls = dir === "down" ? out.get(cur) : inn.get(cur);
        for (const l of ls) {
          if (l.type === "links") continue;
          edges.add(l);
          const nxt = dir === "down" ? l.to : l.from;
          if (!hot.has(nxt)) { hot.add(nxt); stack.push(nxt); }
        }
      }
    };
    walk(id, "down"); walk(id, "up");
    return { hot, edges };
  }
  function renderGraph() {
    const nodes = graphNodes();
    const set = new Set(nodes.map((n) => n.id));
    const cols = [[], [], [], [], [], [], []];
    const areaRank = { storefront: 0, account: 1, admin: 2, system: 3 };
    nodes.sort((a, b) => (areaRank[a.area] - areaRank[b.area]) || ((a.phase ?? 9) - (b.phase ?? 9)) || a.label.localeCompare(b.label))
      .forEach((n) => cols[TY[n.type][0]].push(n));
    const links = BP.links.filter((l) => l.type !== "links" && set.has(l.from) && set.has(l.to));
    const pos = new Map();
    const place = () => cols.forEach((c, ci) => c.forEach((n, i) => pos.set(n.id, { x: PADX + ci * (W + GX), y: TOP + i * (H + GY), c: ci, i })));
    place();
    for (let sweep = 0; sweep < 6; sweep++) {
      const order = sweep % 2 === 0 ? [1, 2, 3, 4, 5, 6] : [5, 4, 3, 2, 1, 0];
      for (const ci of order) {
        const bary = (n) => {
          const nb = links.filter((l) => l.from === n.id || l.to === n.id).map((l) => pos.get(l.from === n.id ? l.to : l.from)).filter((p) => p && p.c !== ci);
          return nb.length ? nb.reduce((a, p) => a + p.i, 0) / nb.length : pos.get(n.id).i;
        };
        cols[ci].sort((a, b) => bary(a) - bary(b));
        place();
      }
    }
    const maxRows = Math.max(...cols.map((c) => c.length), 1);
    const width = PADX * 2 + 7 * W + 6 * GX, height = TOP + maxRows * (H + GY) + 16;
    const sel = state.selected && set.has(state.selected) ? chain(state.selected) : null;
    const heads = ["Pages", "On the page", "What people do", "Who's allowed", "Data", "Then", "What happens next"];
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="How the site connects">`;
    svg += heads.map((h, i) => `<text class="colhead" x="${PADX + i * (W + GX)}" y="24">${h}</text>`).join("");
    for (const l of links) {
      const a = pos.get(l.from), b = pos.get(l.to);
      const color = COLOR[byId.get(l.from).type];
      let d;
      if (b.c > a.c) { const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, dx = (x2 - x1) / 2; d = `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`; }
      else { const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x + W, y2 = b.y + H / 2; d = `M${x1},${y1} C${x1 + 70},${y1} ${x2 + 70},${y2} ${x2},${y2}`; }
      const cls = sel ? (sel.edges.has(l) ? "edge hot" : "edge dim") : "edge";
      svg += `<path class="${cls}" d="${d}" stroke="${color}"${b.c <= a.c ? ' stroke-dasharray="5 4"' : ""}><title>${esc(byId.get(l.from).label)} ${l.type} ${esc(byId.get(l.to).label)}</title></path>`;
    }
    for (const n of nodes) {
      const p = pos.get(n.id);
      const dim = (sel && !sel.hot.has(n.id)) || (state.q && !matches(n));
      const label = n.label.length > 24 ? n.label.slice(0, 23) + "…" : n.label;
      const mark = n.status === "tested" ? "✓" : n.status === "built" ? "●" : n.status === "building" ? "◐" : "";
      svg += `<g class="node ${n.status}${problems.has(n.id) ? " problem" : ""}${dim ? " dim" : ""}" data-id="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.label)}" transform="translate(${p.x},${p.y})">
        <rect class="box" width="${W}" height="${H}" rx="7" stroke="${COLOR[n.type]}" ${state.selected === n.id ? 'style="stroke-width:3"' : ""}></rect>
        <circle cx="12" cy="${H / 2}" r="4" fill="${COLOR[n.type]}"></circle>
        <text x="22" y="${H / 2 + 4}">${esc(label)}</text>
        ${mark ? `<text x="${W - 14}" y="${H / 2 + 4}" text-anchor="middle" style="fill:${n.status === "tested" ? "var(--ok)" : n.status === "building" ? "var(--warn)" : "var(--accent)"}">${mark}</text>` : ""}
        <title>${esc(n.label)}${n.about ? " — " + esc(n.about) : ""}</title></g>`;
    }
    svg += "</svg>";
    $("#graph").innerHTML = svg;
  }

  // ----- build plan -----
  function renderPlan() {
    let html = "";
    for (let ph = 0; ph <= 9; ph++) {
      const items = BP.nodes.filter((n) => n.phase === ph && inArea(n) && matches(n));
      if (!items.length) continue;
      const c = { tested: 0, built: 0, building: 0, planned: 0 };
      items.forEach((n) => c[n.status]++);
      const groups = Object.keys(TY).map((t) => [t, items.filter((n) => n.type === t)]).filter(([, a]) => a.length);
      html += `<article class="phase"><header><h3>Phase ${ph} · ${PH[ph]}</h3>
        <div class="bar">${["tested", "built", "building", "planned"].map((s) => `<i style="width:${(c[s] / items.length) * 100}%;background:${SC[s]}"></i>`).join("")}</div>
        <span class="keys">${c.tested + c.built}/${items.length} done${c.building ? ` · ${c.building} building` : ""}</span></header>
        <div class="groups">${groups.map(([t, a]) => `<div class="group"><h4>${TY[t][1]}s</h4><div class="items">${a.map((n) => `<button class="item ${n.status}" data-id="${esc(n.id)}">${esc(n.label)}</button>`).join("")}</div></div>`).join("")}</div></article>`;
    }
    $("#view-plan").innerHTML = `<div class="phases">${html || "<p class='hint'>Nothing matches.</p>"}</div>`;
  }

  // ----- story panel -----
  function story(n) {
    const p = [];
    const line = (k, v) => v ? p.push(`<p><span class="k">${k}</span>${v}</p>`) : null;
    if (n.type === "page") {
      line("Where", `${AREA_NAME[n.area]}${n.route ? ` at <span class="route">${esc(n.route)}</span>` : ""}${n.parent ? `, inside ${ref(byId.get(n.parent))}` : ""}`);
      line("Who can open it", ACCESS[n.access] + (outs(n.id, "requires").length ? `: ${list(outs(n.id, "requires"))}` : ""));
      line("Shows", list(outs(n.id, "shows")));
      const acts = [...outs(n.id, "calls"), ...outs(n.id, "shows").flatMap((s) => outs(s.id, "calls"))];
      line("People can", list(acts));
      line("Uses data from", list(outs(n.id, "reads")));
      line("Goes to", list(outs(n.id, "links")));
      line("Inside it", list(BP.nodes.filter((x) => x.parent === n.id)));
    } else if (n.type === "section") {
      line("Part of", list(ins(n.id, "shows")));
      line("People can", list(outs(n.id, "calls")));
      line("Uses data from", list(outs(n.id, "reads")));
    } else if (n.type === "action") {
      const from = ins(n.id, "calls");
      line("Started from", from.length ? from.map((s) => ref(s) + (ins(s.id, "shows")[0] ? ` on ${ref(ins(s.id, "shows")[0])}` : "")).join(", ") : "");
      line("Who can do it", ACCESS[n.access] + (outs(n.id, "requires").length ? `: ${list(outs(n.id, "requires"))}` : ""));
      if (n.verify) line("Why it's trusted", esc(n.verify));
      line("Looks at", list(outs(n.id, "reads")));
      line("Changes", list(outs(n.id, "writes")));
      line("Then", list(outs(n.id, "emits")));
      line("Talks to", list(outs(n.id, "uses")));
    } else if (n.type === "permission") {
      line("Lets staff", list(ins(n.id, "requires").filter((x) => x.type === "action")));
      line("Opens pages", list(ins(n.id, "requires").filter((x) => x.type === "page")));
    } else if (n.type === "table") {
      line("Changed by", list(ins(n.id, "writes")));
      line("Shown or used by", list(ins(n.id, "reads")));
    } else if (n.type === "event") {
      line("Happens when", list(ins(n.id, "emits")));
      line("Then", list(outs(n.id, "triggers")));
    } else {
      line("Triggered by", list(ins(n.id, "triggers")));
      line("Changes", list(outs(n.id, "writes")));
      line("Looks at", list(outs(n.id, "reads")));
      line("Then", list(outs(n.id, "emits")));
      line("Talks to", list(outs(n.id, "uses")));
      line("Used by", list(ins(n.id, "uses")));
    }
    return p.join("");
  }
  function openDetail(id) {
    const n = byId.get(id);
    if (!n) return;
    state.selected = id;
    const d = $("#detail");
    d.innerHTML = `<button class="btn close" id="close" aria-label="Close details">Close</button>
      <span class="type" style="color:${COLOR[n.type]}">${TY[n.type][1]}${n.phase !== undefined ? ` · phase ${n.phase} (${PH[n.phase]})` : ""}</span>
      <h2>${esc(n.label)}</h2>
      <div class="meta">${pill(n.status)}${n.file ? `<span class="route">${esc(n.file)}</span>` : ""}</div>
      ${problems.has(id) ? `<div class="warnbox">Staff action with no permission. Anyone signed in as staff could call it. Add a "requires" link and a server-side check.</div>` : ""}
      ${n.about ? `<p>${esc(n.about)}</p>` : ""}
      <div class="story">${story(n)}</div>
      ${state.view !== "connections" ? `<button class="btn" id="show-graph">Show its connections</button>` : `<p class="hint">Everything lit up in the graph is connected to this.</p>`}`;
    d.hidden = false;
    render();
  }
  function closeDetail() { state.selected = null; $("#detail").hidden = true; render(); }

  function render() {
    ["sitemap", "connections", "plan"].forEach((v) => { $("#view-" + v).hidden = state.view !== v; $("#tab-" + v).setAttribute("aria-selected", String(state.view === v)); });
    document.querySelectorAll("[data-area]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.area === state.area)));
    if (state.view === "sitemap") renderSitemap();
    if (state.view === "connections") renderGraph();
    if (state.view === "plan") renderPlan();
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-id], #close, #show-graph, [data-area], .tab");
    if (!t) return;
    if (t.id === "close") return closeDetail();
    if (t.id === "show-graph") { location.hash = "connections"; return; }
    if (t.dataset.area) { state.area = t.dataset.area; return render(); }
    if (t.classList.contains("tab")) { location.hash = t.dataset.view; return; }
    if (t.dataset.id) openDetail(t.dataset.id);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.selected) closeDetail();
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("node")) { e.preventDefault(); openDetail(e.target.dataset.id); }
  });
  $("#q").addEventListener("input", (e) => { state.q = e.target.value.trim().toLowerCase(); render(); });
  const route = () => { const h = location.hash.slice(1); state.view = ["sitemap", "connections", "plan"].includes(h) ? h : "sitemap"; render(); if (state.selected) openDetail(state.selected); };
  window.addEventListener("hashchange", route);
  route();
}

function renderHtml(bp, v, { fragment }) {
  const data = { site: bp.meta.site, updated: bp.meta.updated, nodes: bp.nodes, links: bp.links.map((l) => ({ from: l.from, type: l.type, to: l.to })), problems: problemIds(bp) };
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const fonts = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..700&family=IBM+Plex+Mono:wght@400;500&display=swap">`;
  const body = `<title>${esc(bp.meta.site)} Blueprint</title>
${fragment ? `<meta name="claude:viewport-fit-sides" content="cover">\n` : ""}${fonts}
<style>${CSS}</style>
<div class="wrap">
  <header class="top">
    <span class="eyebrow">Nomsmin blueprint${bp.meta.updated ? ` · updated ${esc(bp.meta.updated)}` : ""}</span>
    <h1>${esc(bp.meta.site)}</h1>
    ${bp.meta.description ? `<p class="lede">${esc(bp.meta.description)}</p>` : `<p class="lede">Every page, what's on it, what each button does, who's allowed, and what happens next.</p>`}
    ${brandStrip(bp.meta.brand)}
    <div class="stats" id="stats"></div>
    <div class="progress"><div class="bar" id="bar"></div><div class="keys" id="keys"></div></div>
    ${v.errors.length ? `<div class="warnbox">${v.errors.length} problem(s) in blueprint.json. Run <code>blueprint.mjs validate</code>.</div>` : ""}
  </header>
  <div class="toolbar">
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" id="tab-sitemap" data-view="sitemap">Site map</button>
      <button class="tab" role="tab" id="tab-connections" data-view="connections">How it connects</button>
      <button class="tab" role="tab" id="tab-plan" data-view="plan">Build plan</button>
    </div>
    <div class="chips" aria-label="Filter by area">
      <button class="chip" data-area="all">Everything</button><button class="chip" data-area="storefront">Storefront</button>
      <button class="chip" data-area="account">Account</button><button class="chip" data-area="admin">Admin</button>
    </div>
    <input class="search" id="q" type="search" placeholder="Search pages, actions, data…" aria-label="Search the blueprint">
  </div>
  <main>
    <section id="view-sitemap"></section>
    <section id="view-connections" hidden>
      <div class="legend" id="legend"></div>
      <p class="hint">Click anything to light up its whole chain: the page, the button, who's allowed, the data it changes, and what happens next. Scroll sideways on small screens.</p>
      <div class="graph-wrap" id="graph"></div>
    </section>
    <section id="view-plan" hidden></section>
  </main>
  <footer class="note">Generated by Nomsmin from docs/nomsmin/blueprint.json. Edit the JSON and run <code>blueprint.mjs render</code> to update this page.</footer>
</div>
<aside class="detail" id="detail" hidden aria-live="polite"></aside>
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
function brandStrip(brand) {
  if (!brand || !brand.colors) return "";
  const checks = brandChecks(brand);
  const fails = checks.filter((r) => !r.ok);
  const row = (label, palette) => palette ? `<div class="brand-row"><span class="eyebrow">${label}</span>${["background", "text", "muted", "primary", "accent"].filter((k) => palette[k]).map((k) =>
    `<span class="swatch"><i style="background:${esc(palette[k])}"></i>${k} ${esc(palette[k])}</span>`).join("")}</div>` : "";
  return `<div class="brand" aria-label="Brand">
    ${row("Light", brand.colors)}${row("Dark", brand.dark)}
    <div class="brand-fonts">${brand.fonts ? `Display <b>${esc(brand.fonts.display || "?")}</b> · Body <b>${esc(brand.fonts.body || "?")}</b> · ` : ""}Mode <b>${esc(brand.mode || "auto")}</b> ·
      ${fails.length ? `<span class="ratio-bad">${fails.length} colour pair(s) fail contrast: ${fails.map((r) => esc(`${r.theme} ${r.name} ${r.ratio ? r.ratio.toFixed(1) + ":1" : ""}`)).join("; ")}</span>` : `All ${checks.length} colour pairs pass contrast`}</div>
  </div>`;
}
function esc(s) { return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

// ---------- main ----------
const v = validate(BP);
if (cmd === "validate") {
  console.log(`Blueprint: ${BP.meta.site} (${BP.nodes.length} nodes, ${BP.links.length} links)`);
  if (!v.errors.length && !v.warnings.length) console.log("✓ No problems found.");
  if (v.errors.length) { console.log(`\n${v.errors.length} error(s):`); v.errors.forEach((e) => console.log("  ✗ " + e)); }
  if (v.warnings.length) { console.log(`\n${v.warnings.length} warning(s):`); v.warnings.forEach((w) => console.log("  ! " + w)); }
  process.exit(v.errors.length ? 1 : 0);
} else if (cmd === "render") {
  if (opt("html-file")) { // write only the visual map, to an exact path (e.g. a GitHub Pages demo)
    const file = path.resolve(opt("html-file"));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, renderHtml(BP, v, { fragment: flag("fragment") }));
    console.log(`Wrote ${file}`);
    process.exit(0);
  }
  const outDir = opt("out") ? path.resolve(opt("out")) : path.dirname(jsonPath);
  fs.mkdirSync(outDir, { recursive: true });
  const htmlFile = path.join(outDir, "blueprint.html"), mdFile = path.join(outDir, "blueprint.md");
  fs.writeFileSync(htmlFile, renderHtml(BP, v, { fragment: flag("fragment") }));
  fs.writeFileSync(mdFile, renderMarkdown(BP, v));
  console.log(`Wrote ${htmlFile}\nWrote ${mdFile}`);
  if (v.errors.length) console.log(`(${v.errors.length} validation error(s) are shown as a warning on the page. Run validate.)`);
} else if (cmd === "slice") {
  const phase = Number(opt("phase"));
  if (!Number.isInteger(phase) || phase < 0 || phase > 9) { console.error("Give --phase 0-9"); process.exit(1); }
  console.log(renderSlice(BP, phase));
} else if (cmd === "check") {
  const { text, report } = check(BP, projectDir, flag("update"));
  console.log(text);
  process.exit(report.missingPermissionCheck.length || report.builtButMissing.length ? 2 : 0);
} else if (cmd === "tests") {
  console.log(renderTestChecklist(BP));
} else {
  usage();
}
