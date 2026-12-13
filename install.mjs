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
//   node install.mjs --help                          show this help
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

// ---------- terminal look (colour only on a real terminal; NO_COLOR turns it off) ----------
const color = process.stdout.isTTY && !process.env.NO_COLOR && process.env.TERM !== "dumb";
const paint = (code) => (t) => (color ? `\x1b[${code}m${t}\x1b[0m` : String(t));
const c = { bold: paint("1"), dim: paint("2"), green: paint("32"), yellow: paint("33"), cyan: paint("36"), blue: paint("38;5;69"), red: paint("31"), inv: paint("7;1") };
const tilde = (p) => (p.startsWith(home) ? "~" + p.slice(home.length) : p);
const bar = c.dim("│");
const say = (line = "") => console.log(line ? `${bar}  ${line}` : bar);
const step = (mark, line) => { console.log(`${mark}  ${line}`); };
const ok = c.green("◇"), active = c.blue("◆"), warn = c.yellow("▲");

function banner() {
  // 5-row block letters, each pixel two characters wide, shaded top to bottom.
  const F = {
    N: ["#...#", "##..#", "#.#.#", "#..##", "#...#"],
    O: [".###.", "#...#", "#...#", "#...#", ".###."],
    M: ["#...#", "##.##", "#.#.#", "#...#", "#...#"],
    S: [".####", "#....", ".###.", "....#", "####."],
    I: ["###", ".#.", ".#.", ".#.", "###"],
  };
  const shades = ["38;5;255", "38;5;252", "38;5;249", "38;5;246", "38;5;243"];
  console.log();
  for (let r = 0; r < 5; r++) {
    const row = [..."NOMSMIN"].map((ch) => F[ch][r].replace(/#/g, "██").replace(/\./g, "  ")).join("  ");
    console.log("  " + (color ? `\x1b[${shades[r]}m${row}\x1b[0m` : row));
  }
  console.log();
}

function box(title, lines) {
  const width = Math.max(title.length + 4, ...lines.map((l) => l.replace(/\x1b\[[\d;]*m/g, "").length + 2), 48);
  console.log(`${ok}  ${title} ${c.dim("─".repeat(Math.max(2, width - title.length)) + "┐")}`);
  console.log(`${bar}${" ".repeat(width + 3)}${c.dim("│")}`);
  for (const l of lines) { const pad = width + 1 - l.replace(/\x1b\[[\d;]*m/g, "").length; console.log(`${bar}  ${l}${" ".repeat(Math.max(1, pad))}${c.dim("│")}`); }
  console.log(c.dim("├" + "─".repeat(width + 3) + "┘"));
}

if (args.includes("--help") || args.includes("-h")) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1).filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n"));
  process.exit(0);
}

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
banner();
console.log(`${c.inv(" nomsmin ")}  ${c.dim(`v${version} · plan and build secure full-stack sites`)}`);
say();
step(ok, `${uninstall ? "Removing" : "Installing"} Nomsmin v${version}${dry ? c.yellow(" (dry run: nothing is written)") : ""}`);
say();
step(ok, `Found ${c.green(targets.length)} skill folder${targets.length === 1 ? "" : "s"}: ${targets.map((t) => t.label.split(" + ")[0]).join(", ")}`);
say();
const summary = [];
for (const t of targets) {
  const dest = path.join(t.target, "nomsmin");
  const legacy = path.join(t.target, "nodmin"); // the skill was called Nodmin before 0.6.0
  if (!uninstall && !dry && exists(path.join(legacy, "SKILL.md"))) { fs.rmSync(legacy, { recursive: true, force: true }); summary.push(c.dim(`  removed the old "nodmin" copy in ${tilde(t.target)}`)); }
  if (uninstall) {
    if (!exists(dest)) { summary.push(`${c.dim("-")} ${c.dim(tilde(dest))}  ${c.dim("not installed")}`); continue; }
    if (!dry) fs.rmSync(dest, { recursive: true, force: true });
    summary.push(`${c.red("x")} ${c.cyan(tilde(dest))}  ${c.dim("removed")}`);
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
  summary.push(`${c.green("✓")} ${c.cyan(tilde(dest))}`);
  summary.push(`  ${c.green("for:")} ${t.label}`);
  summary.push(`  ${c.dim(previous ? (previous === version ? `reinstalled v${version}` : `updated v${previous} → v${version}`) : "new install")}`);
}
box(uninstall ? "Removal summary" : "Installation summary", summary);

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
  say();
  step(active, "Recommended companion skills " + c.dim("(third-party, optional)"));
  COMPANIONS.forEach((co, i) => say(`${c.dim(String(i + 1) + ".")} ${co.pick ? c.green("■") : c.dim("□")} ${co.label}`));
  say();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`${bar}  Install the ticked ones? ${c.bold("[Y]")}es, [n]o, or numbers (e.g. 1,3): `)).trim().toLowerCase();
  rl.close();
  if (answer === "" || answer === "y" || answer === "yes") return COMPANIONS.filter((c) => c.pick);
  if (/^[\d ,]+$/.test(answer)) return answer.split(/[ ,]+/).filter(Boolean).map((n) => COMPANIONS[Number(n) - 1]).filter(Boolean);
  return [];
}

if (!uninstall) {
  const chosen = await chooseCompanions();
  const done = [], skipped = [];
  if (chosen === null) {
    say();
    step(ok, "Companion skills " + c.dim("(optional) were not installed. Add --with-companions, or run any of these:"));
    for (const co of COMPANIONS.filter((co) => co.pick)) say(c.dim(co.cmd.join(" ")));
  }
  for (const co of chosen || []) {
    if (dry) { say(`${c.dim("would run:")} ${co.cmd.join(" ")}${co.then ? " && " + co.then.join(" ") : ""}`); continue; }
    if (co.needs && !has(co.needs)) { skipped.push(`${co.id} (needs ${co.needs})`); continue; }
    console.log(`\n${active}  ${co.label}`);
    const good = run(co.cmd).status === 0 && (!co.then || run(co.then).status === 0);
    (good ? done : skipped).push(good ? co.id : `${co.id} (install failed: ${co.cmd.join(" ")})`);
  }
  if (done.length) { say(); step(ok, `Companions installed: ${c.green(done.join(", "))}`); }
  if (skipped.length) { say(); step(warn, `Skipped ${c.dim("(Nomsmin itself is installed)")}: ${skipped.join("; ")}`); }
}

say();
console.log(`${c.dim("└")}  ${c.green(uninstall ? "Removed." : "Done!")} ${uninstall ? "" : `Restart your agent, then type ${c.bold("/nomsmin")} ${c.dim("(Claude Code)")} or ${c.bold("$nomsmin")} ${c.dim("(Codex)")}, or ask: ${c.cyan('"use nomsmin to plan my online store"')}`}`);
console.log();
