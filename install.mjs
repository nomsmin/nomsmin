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
//   node install.mjs --with-companions               also install the recommended companion skills
//   node install.mjs --with-companions=ponytail,rea  install only the companions you name
//   node install.mjs --no-companions                 never ask about companions
//
// Companions are third-party skills, so they are never installed silently: the installer
// asks first, or follows --with-companions / --no-companions. If one fails, Nomsmin stays installed.
//
// Alternative: `npx skills add nomsmin/nomsmin -g` (the skills CLI knows 40+ agents).

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import readline from "node:readline/promises";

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

// Companion skills (see skills/nomsmin/references/companion-skills.md). `pick: true` is the safe,
// non-overlapping default set. Overlapping or backup design skills are only installed when named.
const scope = flag("project") ? [] : ["-g"];
const COMPANIONS = [
  { id: "impeccable", label: "Impeccable (design direction, owns visual design)", pick: true, cmd: ["npx", "-y", "impeccable", "install"] },
  { id: "emil-kowalski", label: "Emil Kowalski skills (motion and interaction feel)", pick: true, cmd: ["npx", "-y", "skills", "add", "emilkowalski/skills", ...scope, "-y"] },
  { id: "ponytail", label: "Ponytail (write less code)", pick: true, cmd: ["npx", "-y", "skills", "add", "DietrichGebert/ponytail", "-s", "ponytail", "ponytail-review", ...scope, "-y"] },
  { id: "rea", label: "REA (powers rebuild mode)", pick: true, cmd: ["npx", "-y", "skills", "add", "morluto/rea", "-s", "reverse-engineer-anything", ...scope, "-y"] },
  { id: "stageshow", label: "Stageshow (product shots for marketing)", pick: false, cmd: ["npx", "-y", "skills", "add", "benjitaylor/skills", "-s", "stageshow", ...scope, "-y"] },
  { id: "graphify", label: "Graphify (codebase graph; needs uv)", pick: false, needs: "uv", cmd: ["uv", "tool", "install", "graphifyy"], then: ["graphify", "install"] },
  { id: "ui-ux-pro-max", label: "UI UX Pro Max (overlaps Impeccable: pick one)", pick: false, cmd: ["npx", "-y", "skills", "add", "nextlevelbuilder/ui-ux-pro-max-skill", "-s", "ui-ux-pro-max", ...scope, "-y"] },
];
// Not offered here: EGM (installed through its own Claude Code plugin marketplace) and Taste Skill (backup only).

const run = (cmd) => spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit", shell: process.platform === "win32" });
const has = (bin) => spawnSync(process.platform === "win32" ? "where" : "which", [bin], { stdio: "ignore" }).status === 0;

async function chooseCompanions() {
  if (flag("no-companions")) return [];
  const named = opt("with-companions");
  if (named) {
    const ids = named.split(",").map((s) => s.trim());
    for (const id of ids) if (!COMPANIONS.some((c) => c.id === id)) console.log(`  !  Unknown companion "${id}" (known: ${COMPANIONS.map((c) => c.id).join(", ")})`);
    return COMPANIONS.filter((c) => ids.includes(c.id));
  }
  if (flag("with-companions")) return COMPANIONS.filter((c) => c.pick);
  if (!process.stdin.isTTY || dry) return null; // can't ask: install nothing, print the commands
  console.log("\nRecommended companion skills (third-party, optional):");
  COMPANIONS.forEach((c, i) => console.log(`  ${i + 1}. ${c.pick ? "[x]" : "[ ]"} ${c.label}`));
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question("Install the ticked ones? [Y]es, [n]o, or type numbers to pick (e.g. 1,3): ")).trim().toLowerCase();
  rl.close();
  if (answer === "" || answer === "y" || answer === "yes") return COMPANIONS.filter((c) => c.pick);
  if (/^[\d ,]+$/.test(answer)) return answer.split(/[ ,]+/).filter(Boolean).map((n) => COMPANIONS[Number(n) - 1]).filter(Boolean);
  return [];
}

if (!uninstall) {
  const chosen = await chooseCompanions();
  const done = [], skipped = [];
  if (chosen === null) {
    console.log("\nCompanion skills were not installed. Run again with --with-companions, or install any of them yourself:");
    for (const c of COMPANIONS.filter((c) => c.pick)) console.log(`  ${c.cmd.join(" ")}`);
  }
  for (const c of chosen || []) {
    if (dry) { console.log(`  would run: ${c.cmd.join(" ")}${c.then ? " && " + c.then.join(" ") : ""}`); continue; }
    if (c.needs && !has(c.needs)) { skipped.push(`${c.id} (needs ${c.needs})`); continue; }
    console.log(`\n→ ${c.label}`);
    const ok = run(c.cmd).status === 0 && (!c.then || run(c.then).status === 0);
    (ok ? done : skipped).push(ok ? c.id : `${c.id} (install failed: ${c.cmd.join(" ")})`);
  }
  if (done.length) console.log(`\n  ✓  Companions installed: ${done.join(", ")}`);
  if (skipped.length) console.log(`  !  Skipped (Nomsmin itself is installed): ${skipped.join("; ")}`);
}

console.log(`
Restart your agent (or start a new session) so it picks up the skill.
Then ask: "use nomsmin to plan my online store", or type /nomsmin (Claude Code) or $nomsmin (Codex).`);
