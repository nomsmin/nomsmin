#!/usr/bin/env node
// Nomsmin companion-skill check. Node 18+, no dependencies. Read-only.
// Usage: node check-companions.mjs [project-dir] [--md]
// Scans the skill folders of every supported agent (global and project level),
// reports which companion skills are installed, which are missing, overlaps
// between design skills, other admin/builder skills, and copies of Nomsmin itself.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const asMarkdown = args.includes("--md");
const project = path.resolve(args.find((a) => !a.startsWith("--")) || process.cwd());
const home = os.homedir();
const xdg = process.env.XDG_CONFIG_HOME || path.join(home, ".config");
const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };

// Agent → global skill folders (first entry is the agent's config dir used for detection).
const AGENTS = {
  "claude-code": { config: process.env.CLAUDE_CONFIG_DIR || path.join(home, ".claude"), skills: [path.join(process.env.CLAUDE_CONFIG_DIR || path.join(home, ".claude"), "skills")] },
  codex: { config: process.env.CODEX_HOME || path.join(home, ".codex"), skills: [path.join(home, ".agents", "skills"), path.join(process.env.CODEX_HOME || path.join(home, ".codex"), "skills")] },
  cursor: { config: path.join(home, ".cursor"), skills: [path.join(home, ".cursor", "skills")] },
  "gemini-cli": { config: path.join(home, ".gemini"), skills: [path.join(home, ".gemini", "skills"), path.join(home, ".agents", "skills")] },
  opencode: { config: path.join(xdg, "opencode"), skills: [path.join(xdg, "opencode", "skills")] },
  pi: { config: path.join(home, ".pi"), skills: [path.join(home, ".pi", "agent", "skills")] },
  hermes: { config: process.env.HERMES_HOME || path.join(home, ".hermes"), skills: [path.join(process.env.HERMES_HOME || path.join(home, ".hermes"), "skills")] },
  "grok-build": { config: path.join(home, ".grok"), skills: [path.join(home, ".grok", "skills")] },
  "kimi-code": { config: path.join(home, ".kimi"), skills: [path.join(home, ".kimi", "skills")] },
  openclaw: { config: path.join(home, ".openclaw"), skills: [path.join(home, ".openclaw", "skills")] },
  copilot: { config: path.join(home, ".copilot"), skills: [path.join(home, ".copilot", "skills")] },
};
const PROJECT_DIRS = [".claude/skills", ".agents/skills", ".cursor/skills", ".gemini/skills", ".github/skills", ".opencode/skills", ".pi/skills", ".grok/skills"]
  .map((d) => path.join(project, d));

// ---------- find SKILL.md files ----------
function frontmatter(file) {
  let text = "";
  try { text = fs.readFileSync(file, "utf8"); } catch { return {}; }
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const fm = {};
  const lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^(name|description):\s*(.*)$/);
    if (kv) {
      let v = kv[2].trim();
      if (v === ">" || v === "|" || v === ">-" || v === "|-") { // folded block
        const parts = [];
        while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) parts.push(lines[++i].trim());
        v = parts.join(" ");
      }
      fm[kv[1]] = v.replace(/^["']|["']$/g, "");
    }
    const ver = lines[i].match(/^\s+version:\s*["']?([\w.-]+)["']?/);
    if (ver && !fm.version) fm.version = ver[1];
  }
  return fm;
}

function scanDir(dir, depth = 2, found = []) {
  if (!exists(dir) || depth < 0) return found;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return found; }
  for (const e of entries) {
    if (!e.isDirectory() && !e.isSymbolicLink()) continue;
    if (e.name.startsWith(".") && e.name !== ".system") continue; // skip .trash etc.
    const full = path.join(dir, e.name);
    const skillFile = path.join(full, "SKILL.md");
    if (exists(skillFile)) {
      const fm = frontmatter(skillFile);
      found.push({ folder: e.name, name: fm.name || e.name, description: fm.description || "", version: fm.version || null, path: full });
    } else {
      scanDir(full, depth - 1, found); // nested layouts (synced/<id>/<skill>, plugin caches)
    }
  }
  return found;
}

const locations = new Map(); // path → { scope, agents:Set }
const addLoc = (p, scope, agent) => {
  const key = path.resolve(p);
  if (!locations.has(key)) locations.set(key, { scope, agents: new Set() });
  if (agent) locations.get(key).agents.add(agent);
};
const agentsDetected = [];
for (const [agent, cfg] of Object.entries(AGENTS)) {
  if (exists(cfg.config)) agentsDetected.push(agent);
  for (const s of cfg.skills) addLoc(s, "global", agent);
}
for (const d of PROJECT_DIRS) addLoc(d, "project", null);
const claudePluginCache = path.join(AGENTS["claude-code"].config, "plugins", "cache");
addLoc(claudePluginCache, "plugin", "claude-code");

const skills = [];
for (const [dir, info] of locations) {
  const depth = info.scope === "plugin" ? 6 : 2;
  for (const s of scanDir(dir, depth)) skills.push({ ...s, scope: info.scope, agents: [...info.agents], location: dir });
}

// ---------- classify ----------
const norm = (s) => s.toLowerCase();
const EMIL = new Set(["emil-design-eng", "animate", "animate-expo", "review-animations", "improve-animations", "find-animation-opportunities", "remove-animations", "choreograph", "animation-performance", "animation-vocabulary", "apple-design", "pick-ui-library", "prototype", "mobile-native", "break-ui", "ask-sonner", "write-swift"]);
const where = (pred) => skills.filter(pred).map((s) => `${s.path}${s.version ? ` (v${s.version})` : ""}`);

const companions = {
  impeccable: where((s) => norm(s.name) === "impeccable"),
  "emil-kowalski": where((s) => norm(s.name) === "emil-design-eng"),
  ponytail: where((s) => norm(s.name) === "ponytail" || norm(s.name) === "ponytail-review"),
  rea: where((s) => norm(s.name) === "reverse-engineer-anything" || norm(s.name) === "rea"),
  graphify: where((s) => norm(s.name) === "graphify"),
  stageshow: where((s) => norm(s.name) === "stageshow"),
  "ui-ux-pro-max": where((s) => norm(s.name) === "ui-ux-pro-max"),
  egm: where((s) => /(^|[-_ ])(egm|goldfish)([-_ ]|$)/.test(norm(s.name))),
  "skill-creator": where((s) => norm(s.name) === "skill-creator"),
  "taste-skill": where((s) => /taste/.test(norm(s.name))),
};
const emilCount = new Set(skills.filter((s) => EMIL.has(norm(s.name))).map((s) => norm(s.name))).size;

// The graphify CLI: try PATH first, then the usual install dirs (uv tool / pipx / pip --user),
// because a fresh install isn't on PATH until the terminal restarts.
let graphifyCli = null;
{
  const exe = process.platform === "win32" ? "graphify.exe" : "graphify";
  const candidates = ["graphify", path.join(home, ".local", "bin", exe)];
  if (process.platform === "win32" && process.env.APPDATA) {
    const pyRoot = path.join(process.env.APPDATA, "Python");
    try { for (const v of fs.readdirSync(pyRoot)) candidates.push(path.join(pyRoot, v, "Scripts", exe)); } catch {}
  } else {
    candidates.push("/opt/homebrew/bin/graphify", "/usr/local/bin/graphify");
  }
  for (const c of candidates) {
    if (c !== "graphify" && !exists(c)) continue;
    try {
      const r = spawnSync(c, ["--version"], { encoding: "utf8", timeout: 8000 });
      if (r.status === 0) {
        graphifyCli = { version: r.stdout.trim().split(/\r?\n/)[0], command: c, onPath: c === "graphify" };
        break;
      }
    } catch {}
  }
}

const INSTALL = {
  impeccable: { why: "Main UI skill: design direction, polish, critique, anti-AI-slop. Owns visual design in Phases 3, 6, 7.", command: "npx impeccable install" },
  "emil-kowalski": { why: "Motion, interaction details, library picks, mobile feel, break-ui stress tests.", command: "npx skills add emilkowalski/skills" },
  ponytail: { why: "Write-less-code discipline and focused reviews; reinforces Nomsmin's reuse rule.", command: "npx skills add DietrichGebert/ponytail -s ponytail ponytail-review" },
  rea: { why: "Reconstructs built sites; powers rebuild mode for sites the user owns or is authorized to rebuild.", command: "npx skills add morluto/rea -s reverse-engineer-anything" },
  graphify: { why: "Turns the codebase into a searchable knowledge graph; essential for existing projects.", command: "uv tool install graphifyy && graphify install   (or: pipx install graphifyy / pip install graphifyy)" },
  stageshow: { why: "Faux product UI and animated product demos (browser and phone frames, cursor walkthroughs) for the marketing site, docs heroes and investor demos. Phases 6 and 9.", command: "npx skills add benjitaylor/skills -s stageshow" },
};
if (graphifyCli) INSTALL.graphify.command = "graphify install   (the CLI is already installed; this registers the skill)";
const missing = Object.entries(INSTALL)
  .filter(([k]) => companions[k].length === 0)
  .map(([skill, v]) => ({ skill, ...v }));

// Overlapping design authorities
const DESIGN_OVERLAP = /(^|[-_ ])(taste|frontend-design|ui-ux|ux-ui|design-system|ui-design|web-design|design-taste|uiux)([-_ ]|$)/;
const overlapSkills = skills.filter((s) => {
  const n = norm(s.name);
  return n !== "impeccable" && !EMIL.has(n) && n !== "nomsmin" && DESIGN_OVERLAP.test(n);
});
const overlaps = [];
if (companions.impeccable.length && overlapSkills.length) {
  overlaps.push({
    message: "Impeccable and other design-direction skills are both installed. Two design authorities give opposite advice; keep Impeccable for Nomsmin projects and disable the others for this project (ask before removing anything).",
    skills: [...new Set(overlapSkills.map((s) => s.name))],
    locations: overlapSkills.map((s) => s.path),
  });
} else if (!companions.impeccable.length && overlapSkills.length > 1) {
  overlaps.push({ message: "Several design-direction skills are installed and Impeccable isn't. Pick one as the design source of truth and record it in decisions.md.", skills: [...new Set(overlapSkills.map((s) => s.name))] });
}

// Other admin / full-stack builders
const ADMINISH = /(admin[-_ ]?panel|admin[-_ ]?dashboard|saas[-_ ]?(builder|boilerplate|admin)|back[-_ ]?office|rbac|dashboard[-_ ]?design|crud[-_ ]?admin)/;
const otherAdminSkills = skills
  .filter((s) => norm(s.name) !== "nomsmin" && (ADMINISH.test(norm(s.name)) || ADMINISH.test(norm(s.description).slice(0, 200))))
  .map((s) => ({ name: s.name, path: s.path }));

// Nomsmin copies
const nomsminCopies = skills.filter((s) => ["nomsmin", "nodmin"].includes(norm(s.name))).map((s) => ({ path: s.path, version: s.version, agents: s.agents }));
const nomsminVersions = [...new Set(nomsminCopies.map((c) => c.version))];

const result = {
  project,
  agentsDetected,
  installed: Object.fromEntries(Object.entries(companions).map(([k, v]) => [k, v])),
  emilSkillsFound: emilCount,
  graphifyCli,
  missing,
  overlaps,
  otherAdminSkills,
  nomsminCopies,
  nomsminVersionMismatch: nomsminVersions.length > 1 ? nomsminVersions : null,
  notes: [
    "Missing companions are recommendations, never blockers. The user decides what to install.",
    "The same skill in several agent folders is normal: each agent reads its own folder.",
    companions["taste-skill"].length && companions.impeccable.length ? "Taste Skill is a backup for Impeccable; disable it while Impeccable is installed." : null,
    otherAdminSkills.length ? "Inside a Nomsmin project, Nomsmin owns plan, structure and safety rules; other admin/dashboard skills may help with visuals only if they don't contradict admin-panel.md." : null,
    nomsminVersions.length > 1 ? "Different Nomsmin versions are installed in different folders; offer to replace the older copies." : null,
  ].filter(Boolean),
};

if (!asMarkdown) {
  console.log(JSON.stringify(result, null, 2));
} else {
  const out = [
    "# Nomsmin companion check",
    `- **Agents detected:** ${agentsDetected.join(", ") || "none"}`,
    ...Object.entries(companions).map(([k, v]) => `- **${k}:** ${v.length ? `installed (${v.length} location${v.length > 1 ? "s" : ""})` : "not found"}`),
    `- **graphify CLI:** ${graphifyCli ? graphifyCli.version + (graphifyCli.onPath ? "" : " (not on PATH; use " + graphifyCli.command + ")") : "not found"}`,
    "", "## Missing", ...(missing.length ? missing.map((m) => `- **${m.skill}**: ${m.why}\n  Install: \`${m.command}\``) : ["- none"]),
    "", "## Overlaps", ...(overlaps.length ? overlaps.map((o) => `- ${o.message} (${o.skills.join(", ")})`) : ["- none"]),
    "", "## Other admin/builder skills", ...(otherAdminSkills.length ? otherAdminSkills.map((s) => `- ${s.name}: ${s.path}`) : ["- none"]),
    "", "## Nomsmin copies", ...(nomsminCopies.length ? nomsminCopies.map((c) => `- v${c.version || "?"}: ${c.path}`) : ["- none"]),
  ];
  console.log(out.join("\n"));
}
