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
//   node install.mjs --with-companions               also install the recommended companion skills you don't have yet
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
import { emitKeypressEvents } from "node:readline";

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(here, "skills", "nomsmin");
const home = os.homedir();
const xdg = process.env.XDG_CONFIG_HOME || path.join(home, ".config");
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
const claudeHome = process.env.CLAUDE_CONFIG_DIR || path.join(home, ".claude");

// ---------- terminal look (colour and animation only on a real terminal; NO_COLOR turns colour off) ----------
const tty = Boolean(process.stdout.isTTY);
const color = tty && !process.env.NO_COLOR && process.env.TERM !== "dumb";
const truecolor = color && Boolean(/truecolor|24bit/i.test(process.env.COLORTERM || "") || process.env.WT_SESSION || /^(vscode|iTerm\.app|WezTerm|ghostty|Hyper)$/.test(process.env.TERM_PROGRAM || ""));
const paint = (code) => (t) => (color ? `\x1b[${code}m${t}\x1b[0m` : String(t));
const c = { bold: paint("1"), dim: paint("2"), italic: paint("3"), green: paint("38;5;78"), yellow: paint("33"), cyan: paint("38;5;117"), blue: paint("38;5;111"), violet: paint("38;5;141"), pink: paint("38;5;211"), red: paint("31") };
const fg = ([r, g, bl]) => (truecolor ? `38;2;${r};${g};${bl}` : `38;5;${16 + 36 * Math.round((r / 255) * 5) + 6 * Math.round((g / 255) * 5) + Math.round((bl / 255) * 5)}`);
const STOPS = [[96, 165, 250], [167, 139, 250], [244, 114, 182]]; // blue, violet, pink
function hue(t) {
  const x = Math.max(0, Math.min(1, t)) * (STOPS.length - 1), i = Math.min(Math.floor(x), STOPS.length - 2), f = x - i;
  return STOPS[i].map((v, k) => Math.round(v + (STOPS[i + 1][k] - v) * f));
}
const gradient = (text, dimShadow = false) => {
  if (!color) return text;
  const chars = [...text], n = Math.max(1, chars.length - 1);
  return chars.map((ch, i) => {
    if (ch === " ") return ch;
    let rgb = hue(i / n);
    if (dimShadow && ch !== "█") rgb = rgb.map((v) => Math.round(v * 0.5));
    return `\x1b[${fg(rgb)}m${ch}`;
  }).join("") + "\x1b[0m";
};
const vis = (s) => [...String(s).replace(/\x1b\[[\d;?]*[A-Za-z]/g, "")].length;
const tilde = (p) => (p.startsWith(process.cwd() + path.sep) ? "." + p.slice(process.cwd().length) : p.startsWith(home) ? "~" + p.slice(home.length) : p);
const bar = c.dim("│");
const say = (line = "") => console.log(line ? `${bar}  ${line}` : bar);
const step = (mark, line) => console.log(`${mark}  ${line}`);
const ok = c.green("◇"), active = c.cyan("◆"), warn = c.yellow("▲");
if (tty) process.on("exit", () => process.stdout.write("\x1b[?25h")); // always give the cursor back

function banner() {
  const L = {
    N: ["███╗   ██╗", "████╗  ██║", "██╔██╗ ██║", "██║╚██╗██║", "██║ ╚████║", "╚═╝  ╚═══╝"],
    O: [" ██████╗ ", "██╔═══██╗", "██║   ██║", "██║   ██║", "╚██████╔╝", " ╚═════╝ "],
    M: ["███╗   ███╗", "████╗ ████║", "██╔████╔██║", "██║╚██╔╝██║", "██║ ╚═╝ ██║", "╚═╝     ╚═╝"],
    S: ["███████╗", "██╔════╝", "███████╗", "╚════██║", "███████║", "╚══════╝"],
    I: ["██╗", "██║", "██║", "██║", "██║", "╚═╝"],
  };
  console.log();
  if ((process.stdout.columns || 80) < 72) { console.log("  " + c.bold(gradient("N O M S M I N"))); console.log(); return; }
  for (let r = 0; r < 6; r++) console.log("  " + gradient([..."NOMSMIN"].map((ch) => L[ch][r]).join(" "), true));
  console.log();
  console.log("  " + c.bold(gradient("plan and build secure full-stack sites")) + c.dim(`  ·  v${version}`));
  console.log();
  for (const l of [
    "Your coding agent plans the whole site before writing code: every page,",
    "action and permission on one map. Then it builds phase by phase, with",
    "security tests, real motion and a design that doesn't look AI-made.",
  ]) console.log("  " + c.dim(l));
  console.log();
  const tags = ["map first", "secure by default", "real design", "3 build levels"];
  console.log("  " + tags.map((t, i) => `${color ? `\x1b[${fg(hue(i / (tags.length - 1)))}m◆\x1b[0m` : "◆"} ${t}`).join("   "));
  console.log();
}

// A clack-style note: the title on the rail, a rounded box, the rail carries on below it.
function box(title, lines, mark = ok) {
  const W = 3 + Math.max(vis(title) + 6, ...lines.map(vis), 64) + 2;
  console.log(`${mark}  ${c.bold(title)} ${c.dim("─".repeat(W - 4 - vis(title)) + "╮")}`);
  const edge = c.dim("│");
  console.log(`${bar}${" ".repeat(W - 1)}${edge}`);
  for (const l of lines) console.log(`${bar}  ${l}${" ".repeat(W - 3 - vis(l))}${edge}`);
  console.log(`${bar}${" ".repeat(W - 1)}${edge}`);
  console.log(c.dim("├" + "─".repeat(W - 1) + "╯"));
}

// Spinner while work runs; on a non-terminal it only prints the finished line.
async function task(label, work, doneLabel) {
  if (!tty) { const r = await work(); step(ok, doneLabel || label); return r; }
  const frames = ["◒", "◐", "◓", "◑"];
  let i = 0, r, err;
  process.stdout.write("\x1b[?25l");
  const draw = () => process.stdout.write(`\r\x1b[2K${c.violet(frames[i++ % frames.length])}  ${label}${c.dim(".".repeat(Math.floor(i / 3) % 4))}`);
  draw();
  const timer = setInterval(draw, 90);
  const start = Date.now();
  try { r = await work(); } catch (e) { err = e; }
  const rest = 450 - (Date.now() - start);
  if (rest > 0) await new Promise((res) => setTimeout(res, rest));
  clearInterval(timer);
  process.stdout.write("\r\x1b[2K\x1b[?25h");
  if (err) { step(c.red("■"), `${label} ${c.red("failed")}`); throw err; }
  step(ok, doneLabel || label);
  return r;
}

// Arrow-key multi-select (space to tick, enter to confirm). Returns null if the terminal can't do raw keys.
function multiselect(title, items) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") return Promise.resolve(null);
  return new Promise((resolve) => {
    let cur = 0, drawn = 0;
    const sel = items.map((it) => Boolean(it.checked));
    const rail = c.cyan("│");
    const render = () => [
      `${active}  ${c.bold(title)}`,
      ...items.map((it, i) => {
        const here = i === cur;
        const box = sel[i] ? c.green("◼") : c.dim("◻");
        return `${rail}  ${here ? c.cyan("❯") : " "} ${box} ${here ? c.bold(it.name) : it.name}${it.hint ? "  " + c.dim(it.hint) : ""}`;
      }),
      `${rail}`,
      `${rail}  ${c.dim("↑ ↓ move   space tick   a all   enter confirm   esc skip")}`,
      c.cyan("└"),
    ];
    const draw = () => {
      if (drawn) process.stdout.write(`\x1b[${drawn}A`);
      const ls = render();
      process.stdout.write(ls.map((l) => "\x1b[2K" + l).join("\n") + "\n");
      drawn = ls.length;
    };
    const finish = (picked) => {
      process.stdin.off("keypress", onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write(`\x1b[${drawn}A\x1b[0J\x1b[?25h`);
      step(ok, c.bold(title));
      say(c.dim(picked.length ? picked.map((p) => p.name).join(", ") : "none"));
      resolve(picked);
    };
    const onKey = (str, key = {}) => {
      if (key.ctrl && key.name === "c") { process.stdin.setRawMode(false); process.stdout.write("\x1b[?25h\n"); process.exit(130); }
      if (key.name === "up" || key.name === "k") cur = (cur - 1 + items.length) % items.length;
      else if (key.name === "down" || key.name === "j") cur = (cur + 1) % items.length;
      else if (key.name === "space") sel[cur] = !sel[cur];
      else if (str === "a") { const all = sel.every(Boolean); sel.fill(!all); }
      else if (key.name === "return" || key.name === "enter") return finish(items.filter((_, i) => sel[i]));
      else if (key.name === "escape") return finish([]);
      draw();
    };
    emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdout.write("\x1b[?25l");
    draw();
    process.stdin.on("keypress", onKey);
  });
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
console.log(`${c.dim("┌")}  ${c.bold(uninstall ? "Remove Nomsmin" : "Install Nomsmin")}${dry ? c.yellow("   dry run: nothing is written") : ""}`);
say();
step(ok, `Found ${c.bold(targets.length)} skill folder${targets.length === 1 ? "" : "s"}`);
for (const t of targets) say(c.dim(`${tilde(t.target)}  ${t.label}`));
say();
const summary = [];
const results = [];
await task(
  uninstall ? "Removing Nomsmin" : dry ? "Checking the folders" : "Copying Nomsmin",
  async () => {
    for (const t of targets) {
      const dest = path.join(t.target, "nomsmin");
      const legacy = path.join(t.target, "nodmin"); // the skill was called Nodmin before 0.6.0
      if (!uninstall && !dry && exists(path.join(legacy, "SKILL.md"))) { await fs.promises.rm(legacy, { recursive: true, force: true }); results.push({ t, dest, note: "removed the old nodmin copy" }); }
      if (uninstall) {
        if (!exists(dest)) { results.push({ t, dest, state: "absent" }); continue; }
        if (!dry) await fs.promises.rm(dest, { recursive: true, force: true });
        results.push({ t, dest, state: "removed" });
        continue;
      }
      let previous = null;
      if (exists(path.join(dest, "SKILL.md"))) previous = (fs.readFileSync(path.join(dest, "SKILL.md"), "utf8").match(/version:\s*"?([\w.-]+)/) || [])[1] || "?";
      if (!dry) {
        await fs.promises.mkdir(t.target, { recursive: true });
        if (exists(dest)) await fs.promises.rm(dest, { recursive: true, force: true });
        await fs.promises.cp(source, dest, { recursive: true, filter: (src) => !src.split(path.sep).includes("evals") }); // tests aren't needed at runtime
      }
      results.push({ t, dest, previous });
    }
  },
  uninstall ? `Removed from ${targets.length} folder${targets.length === 1 ? "" : "s"}` : `${dry ? "Would copy" : "Copied"} into ${targets.length} folder${targets.length === 1 ? "" : "s"}`,
);
say();
for (const r of results) {
  if (r.note) { summary.push(c.dim(`  ${r.note} in ${tilde(r.t.target)}`)); continue; }
  if (uninstall) {
    summary.push(r.state === "absent" ? `${c.dim("–")} ${c.dim(tilde(r.dest))}  ${c.dim("not installed")}` : `${c.red("✗")} ${c.cyan(tilde(r.dest))}  ${c.dim("removed")}`);
    continue;
  }
  const what = r.previous ? (r.previous === version ? c.dim(`reinstalled v${version}`) : `${c.dim("updated")} ${c.dim("v" + r.previous)} ${c.dim("→")} ${c.green("v" + version)}`) : c.pink("new");
  if (summary.length) summary.push("");
  summary.push(`${c.green("✓")} ${c.cyan(tilde(r.dest))}   ${what}`);
  summary.push(`  ${c.dim("for")} ${r.t.label}`);
}
box(uninstall ? "Removal summary" : dry ? "Would install" : "Installed", summary);

if (!uninstall) {
  const refs = fs.readdirSync(path.join(source, "references")).filter((f) => f.endsWith(".md")).length;
  const scripts = fs.readdirSync(path.join(source, "scripts")).filter((f) => f.endsWith(".mjs")).length;
  const styleDir = path.join(source, "styles");
  const styles = exists(styleDir) ? fs.readdirSync(styleDir).filter((f) => /^style-\d+\.json$/.test(f)).length : 0;
  const row = (n, what, why) => `${c.violet("✦")} ${c.bold(String(n).padStart(2))} ${what.padEnd(17)} ${c.dim(why)}`;
  say();
  box("What's inside", [
    row(3, "build levels", "Basic · Intermediate · Advanced"),
    row(10, "safety rules", "on at every level, never skipped"),
    row(refs, "reference guides", "loaded only in the phase that needs them"),
    row(styles, "design styles", "mixed by the design dice, never the same site twice"),
    row(scripts, "scripts", "blueprint, styles, scanner, screenshots, release gate"),
  ]);
}

// Companion skills (see skills/nomsmin/references/companion-skills.md). `pick: true` is the safe,
// non-overlapping default set. `pick: "if-available"` is ticked only when its tool (`needs`) is on this
// computer. Overlapping or backup design skills aren't offered here (UI UX Pro Max, Taste Skill).
const scope = flag("project") ? [] : ["-g"];
const COMPANIONS = [
  { id: "impeccable", label: "Impeccable (design direction, owns visual design)", pick: true, cmd: ["npx", "-y", "impeccable", "install"] },
  { id: "emil-kowalski", label: "Emil Kowalski skills (motion and interaction feel)", pick: true, cmd: ["npx", "-y", "skills", "add", "emilkowalski/skills", ...scope, "-y"] },
  { id: "ponytail", label: "Ponytail (write less code)", pick: true, cmd: ["npx", "-y", "skills", "add", "DietrichGebert/ponytail", "-s", "ponytail", "ponytail-review", ...scope, "-y"] },
  { id: "rea", label: "REA (powers rebuild mode)", pick: true, cmd: ["npx", "-y", "skills", "add", "morluto/rea", "-s", "reverse-engineer-anything", ...scope, "-y"] },
  { id: "stageshow", label: "Stageshow (product shots for marketing)", pick: false, cmd: ["npx", "-y", "skills", "add", "benjitaylor/skills", "-s", "stageshow", ...scope, "-y"] },
  { id: "graphify", label: "Graphify (codebase graph, so changes don't break working code; needs uv)", pick: "if-available", needs: "uv", cmd: ["uv", "tool", "install", "graphifyy"], then: ["graphify", "install"] },
];
// Not offered here: EGM (installed through its own Claude Code plugin marketplace), Taste Skill (backup only)
// and UI UX Pro Max (a second design authority that fights Impeccable; install it by hand only to replace Impeccable).

// Which companions are already installed? Look for their SKILL.md (by folder or by `name:`) in every agent's
// skill folder and in Claude Code's plugin cache, the same way scripts/check-companions.mjs does.
const SKILL_NAMES = { impeccable: ["impeccable"], "emil-kowalski": ["emil-design-eng"], ponytail: ["ponytail"], rea: ["reverse-engineer-anything"], stageshow: ["stageshow"], graphify: ["graphify"] };
function installedSkillNames() {
  const names = new Set();
  const walk = (dir, depth) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name.startsWith(".")) continue;
      const full = path.join(dir, e.name);
      const skillFile = path.join(full, "SKILL.md");
      if (exists(skillFile)) {
        names.add(e.name.toLowerCase());
        try { const m = fs.readFileSync(skillFile, "utf8").match(/^name:\s*["']?([^"'\r\n]+)/m); if (m) names.add(m[1].trim().toLowerCase()); } catch {}
      } else if (depth > 0 && (e.isDirectory() || e.isSymbolicLink())) walk(full, depth - 1);
    }
  };
  for (const dir of new Set([...AGENTS.map((a) => a.target), ...targets.map((t) => t.target)])) walk(dir, 2);
  walk(path.join(claudeHome, "plugins", "cache"), 5);
  return names;
}
if (!uninstall) {
  const have = installedSkillNames();
  for (const co of COMPANIONS) co.installed = (SKILL_NAMES[co.id] || [co.id]).some((n) => have.has(n));
}
// Windows needs a shell to find npx.cmd. Newer Node warns (DEP0190) when args go to a shell as an array,
// so there they go as one string. The commands are fixed in this file, never typed by the user.
const run = (cmd) => (process.platform === "win32"
  ? spawnSync(cmd.join(" "), { stdio: "inherit", shell: true })
  : spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit" }));
const has = (bin) => spawnSync(process.platform === "win32" ? "where" : "which", [bin], { stdio: "ignore" }).status === 0;
for (const co of COMPANIONS) if (co.pick === "if-available") { co.available = has(co.needs); co.pick = co.available; }
const missingPicks = () => COMPANIONS.filter((co) => co.pick && !co.installed);

async function chooseCompanions() {
  if (flag("no-companions")) return [];
  const named = opt("with-companions");
  if (named) {
    const ids = named.split(",").map((x) => x.trim());
    for (const id of ids) if (!COMPANIONS.some((co) => co.id === id)) step(warn, `Unknown companion "${id}" ${c.dim(`(known: ${COMPANIONS.map((co) => co.id).join(", ")})`)}`);
    return COMPANIONS.filter((co) => ids.includes(co.id));
  }
  const already = COMPANIONS.filter((co) => co.installed);
  if (!missingPicks().length) {
    // Everything recommended is already there: don't ask again.
    say();
    step(ok, `Companion skills already installed: ${c.green(already.map((co) => co.label.replace(/ \(.*$/, "")).join(", "))}`);
    return [];
  }
  if (flag("with-companions")) return missingPicks();
  if (!process.stdin.isTTY || dry) return null; // can't ask: install nothing, print the commands
  say();
  const items = COMPANIONS.map((co) => { const m = co.label.match(/^(.*?) \((.*)\)$/) || [null, co.label, ""]; return { co, name: m[1], hint: co.installed ? c.green("installed") : co.available === false ? `${m[2]} ${c.dim("· install uv first: https://docs.astral.sh/uv/")}` : m[2], checked: Boolean(co.pick) && !co.installed }; });
  const picked = await multiselect("Add companion skills? " + c.dim("(third-party, optional)"), items);
  if (picked) return picked.map((p) => p.co);
  // No raw keys (some Windows shells): fall back to a typed answer.
  step(active, "Recommended companion skills " + c.dim("(third-party, optional)"));
  COMPANIONS.forEach((co, i) => say(`${c.dim(String(i + 1) + ".")} ${co.pick && !co.installed ? c.green("◼") : c.dim("◻")} ${co.label}${co.installed ? " " + c.green("(installed)") : ""}`));
  say();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`${bar}  Install the ticked ones? ${c.bold("[Y]")}es, [n]o, or numbers (e.g. 1,3): `)).trim().toLowerCase();
  rl.close();
  if (answer === "" || answer === "y" || answer === "yes") return missingPicks();
  if (/^[\d ,]+$/.test(answer)) return answer.split(/[ ,]+/).filter(Boolean).map((n) => COMPANIONS[Number(n) - 1]).filter(Boolean);
  return [];
}

if (!uninstall) {
  const chosen = await chooseCompanions();
  const done = [], skipped = [];
  if (chosen === null) {
    say();
    box("Companion skills " + c.dim("(optional, not installed)"), [
      c.dim("Add --with-companions, or run any of these:"),
      "",
      ...missingPicks().map((co) => `${c.dim("$")} ${co.cmd.join(" ")}${co.then ? " && " + co.then.join(" ") : ""}`),
    ]);
  }
  for (const co of chosen || []) {
    if (dry) { say(`${c.dim("would run:")} ${co.cmd.join(" ")}${co.then ? " && " + co.then.join(" ") : ""}`); continue; }
    if (co.needs && !has(co.needs)) { skipped.push(`${co.id} (needs ${co.needs})`); continue; }
    say();
    step(active, `Installing ${c.bold(co.label)}`);
    const good = run(co.cmd).status === 0 && (!co.then || run(co.then).status === 0);
    (good ? done : skipped).push(good ? co.id : `${co.id} (install failed: ${co.cmd.join(" ")})`);
  }
  if (done.length) { say(); step(ok, `Companions installed: ${c.green(done.join(", "))}`); }
  if (skipped.length) { say(); step(warn, `Skipped ${c.dim("(Nomsmin itself is installed)")}: ${skipped.join("; ")}`); }

  say();
  box("Next steps", [
    `${c.violet("1")}  Restart your coding agent`,
    `${c.violet("2")}  Type ${c.cyan("/nomsmin")} ${c.dim("(Claude Code)")} or ${c.cyan("$nomsmin")} ${c.dim("(Codex)")}`,
    `${c.violet("3")}  Or just ask: ${c.italic('"use nomsmin to plan my online store"')}`,
    "",
    c.dim(`Free and open source. If it helps you, a star helps others find it: ${c.cyan("github.com/nomsmin/nomsmin")}`),
  ]);
}

say();
console.log(`${c.dim("└")}  ${uninstall && !dry ? c.green("Nomsmin removed.") : gradient(dry ? "Dry run finished. Nothing was written." : `Nomsmin v${version} is ready. Happy building!`)}`);
console.log();
