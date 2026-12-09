#!/usr/bin/env node
// Nomsmin installer. Copies skills/nomsmin into the global skills folder of every
// coding agent found on this machine. Node 18+, no dependencies.
//
//   node install.mjs                 install for every detected agent
//   node install.mjs --agents=claude-code,codex
//   node install.mjs --all           install for every supported agent, detected or not
//   node install.mjs --project       install into ./.agents/skills and ./.claude/skills
//   node install.mjs --dry-run       show what would happen
//   node install.mjs --uninstall     remove Nomsmin from those folders
//
// Alternative: `npx skills add NomanSadi/nomsmin -g` (the skills CLI knows 40+ agents).

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(here, "skills", "nomsmin");
const home = os.homedir();
const xdg = process.env.XDG_CONFIG_HOME || path.join(home, ".config");
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
const claudeHome = process.env.CLAUDE_CONFIG_DIR || path.join(home, ".claude");

// detect: the agent's config dir; target: where its skills live.
// ~/.agents/skills is the cross-agent standard folder (Codex, Gemini CLI, OpenCode and
// other spec-compliant agents read it), so those agents don't get a second copy.
const AGENTS = [
  { id: "agents-standard", label: "Codex, Gemini CLI, OpenCode + any Agent Skills reader", detect: null, target: path.join(home, ".agents", "skills") },
  { id: "claude-code", label: "Claude Code", detect: claudeHome, target: path.join(claudeHome, "skills") },
  { id: "cursor", label: "Cursor", detect: path.join(home, ".cursor"), target: path.join(home, ".cursor", "skills") },
  { id: "copilot", label: "GitHub Copilot CLI", detect: path.join(home, ".copilot"), target: path.join(home, ".copilot", "skills") },
  { id: "pi", label: "Pi", detect: path.join(home, ".pi"), target: path.join(home, ".pi", "agent", "skills") },
  { id: "hermes", label: "Hermes", detect: process.env.HERMES_HOME || path.join(home, ".hermes"), target: path.join(process.env.HERMES_HOME || path.join(home, ".hermes"), "skills") },
  { id: "grok-build", label: "Grok Build", detect: path.join(home, ".grok"), target: path.join(home, ".grok", "skills") },
  { id: "kimi-code", label: "Kimi Code", detect: path.join(home, ".kimi"), target: path.join(home, ".kimi", "skills") },
  { id: "openclaw", label: "OpenClaw", detect: path.join(home, ".openclaw"), target: path.join(home, ".openclaw", "skills") },
  // Only with --all or --agents: these read ~/.agents/skills already.
  { id: "codex-legacy", label: "Codex (legacy ~/.codex/skills)", detect: null, optIn: true, target: path.join(process.env.CODEX_HOME || path.join(home, ".codex"), "skills") },
  { id: "opencode", label: "OpenCode (own folder)", detect: null, optIn: true, target: path.join(xdg, "opencode", "skills") },
  { id: "gemini-cli", label: "Gemini CLI (own folder)", detect: null, optIn: true, target: path.join(home, ".gemini", "skills") },
];

if (!exists(path.join(source, "SKILL.md"))) {
  console.error(`Can't find ${path.join(source, "SKILL.md")}. Run this from the Nomsmin repo.`);
  process.exit(1);
}
const version = (fs.readFileSync(path.join(source, "SKILL.md"), "utf8").match(/version:\s*"?([\w.-]+)/) || [])[1] || "?";

let targets;
if (flag("project")) {
  targets = [
    { id: "project-agents", label: "this project (.agents/skills)", target: path.join(process.cwd(), ".agents", "skills") },
    { id: "project-claude", label: "this project (.claude/skills)", target: path.join(process.cwd(), ".claude", "skills") },
  ];
} else if (opt("agents")) {
  const wanted = new Set(opt("agents").split(",").map((s) => s.trim()));
  if ([...wanted].some((w) => ["codex", "gemini-cli", "opencode"].includes(w))) wanted.add("agents-standard");
  targets = AGENTS.filter((a) => wanted.has(a.id));
} else if (flag("all")) {
  targets = AGENTS;
} else {
  targets = AGENTS.filter((a) => !a.optIn && (a.detect === null || exists(a.detect)));
}

const dry = flag("dry-run");
const uninstall = flag("uninstall");
console.log(`Nomsmin v${version} ${uninstall ? "uninstall" : "install"}${dry ? " (dry run)" : ""}\n`);

for (const t of targets) {
  const dest = path.join(t.target, "nomsmin");
  const legacy = path.join(t.target, "nodmin"); // the skill was called Nodmin before 0.6.0
  if (!uninstall && !dry && exists(path.join(legacy, "SKILL.md"))) { fs.rmSync(legacy, { recursive: true, force: true }); console.log(`  -  ${t.label}: removed old "nodmin" copy`); }
  if (uninstall) {
    if (!exists(dest)) { console.log(`  -  ${t.label}: not installed`); continue; }
    if (!dry) fs.rmSync(dest, { recursive: true, force: true });
    console.log(`  x  ${t.label}: removed ${dest}`);
    continue;
  }
  let previous = null;
  if (exists(path.join(dest, "SKILL.md"))) {
    previous = (fs.readFileSync(path.join(dest, "SKILL.md"), "utf8").match(/version:\s*"?([\w.-]+)/) || [])[1] || "?";
  }
  if (!dry) {
    fs.mkdirSync(t.target, { recursive: true });
    if (exists(dest)) fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(source, dest, {
      recursive: true,
      filter: (src) => !src.split(path.sep).includes("evals"), // tests aren't needed at runtime
    });
  }
  console.log(`  ✓  ${t.label}: ${dest}${previous ? `  (replaced v${previous})` : ""}`);
}

console.log(`
Restart your agent (or start a new session) so it picks up the skill.
Then ask: "use nomsmin to plan my online store", or type /nomsmin (Claude Code) or $nomsmin (Codex).
Recommended companions: npx impeccable install · npx skills add emilkowalski/skills · uv tool install graphifyy && graphify install`);
