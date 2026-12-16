#!/usr/bin/env node
// Nomsmin design review: an opt-in loop where the owner marks problems on the design before
// anything is built, the agent revises in rounds (v1, v2, ...), and the build starts only from
// an approved round. Node 18+, zero dependencies. Nothing is sent anywhere.
//
//   node design-review.mjs board   <project-dir> [--round v2]          write docs/nomsmin/design-review.html
//   node design-review.mjs import  <project-dir> <notes.json>          add the notes the owner exported
//   node design-review.mjs note    <project-dir> --page home --text "..." [--view phone] [--round v1]
//   node design-review.mjs status  <project-dir> [--json]              open notes, answers, approval
//   node design-review.mjs answer  <project-dir> <note-id> --status fixed|kept|question --reply "..."
//   node design-review.mjs approve <project-dir> [--round v2] [--force]
//   node design-review.mjs team    <project-dir> [--design gemini-cli] [--build claude-code] [--set role=agent]
//   node design-review.mjs handoff <project-dir> --to build              write docs/nomsmin/handoff.md for the next agent
//   node design-review.mjs figma check|link|pull|reply <project-dir> ...  the same loop with Figma comments (FIGMA_TOKEN)
//
// Mockups live in docs/nomsmin/mockups/<round>/ as .html files (static pages the agent wrote)
// or .png/.jpg/.webp images (screenshots). Notes live in docs/nomsmin/design-feedback.json.

import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const cmd = argv[0];
const VALUE_FLAGS = ["round", "page", "text", "view", "status", "reply", "mode", "design", "build", "set", "to", "file"];
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const flag = (n) => argv.includes(`--${n}`);
const sub = cmd === "figma" ? argv[1] : null;
const positional = argv.slice(cmd === "figma" ? 2 : 1).filter((a, i, arr) => !a.startsWith("--") && !(i > 0 && VALUE_FLAGS.includes(String(arr[i - 1]).replace(/^--/, ""))));

const USAGE = `Nomsmin design review (opt-in: only when the owner asks to review the design before the build)

  board   <project-dir> [--round v2]           Write docs/nomsmin/design-review.html from docs/nomsmin/mockups/<round>/
  import  <project-dir> <notes.json>           Add the notes the owner exported from the review page
  note    <project-dir> --page <page> --text "..." [--view desktop|phone] [--round v1]
                                               Add a note the owner gave in chat or on a screenshot
  status  <project-dir> [--json]               Open notes, answers and approval
  answer  <project-dir> <note-id> --status fixed|kept|question --reply "..."
                                               Record what you did about a note (shown to the owner)
  approve <project-dir> [--round v2] [--force] Mark a round approved (refuses while notes are open)
  team    <project-dir> [--design <agent>] [--build <agent>] [--set <role>=<agent>]
                                               Who does which job (e.g. Gemini CLI designs, Claude Code builds)
  handoff <project-dir> --to <role>            Write docs/nomsmin/handoff.md so the next agent picks up cleanly

Figma (the owner comments in Figma instead of on the review page; needs FIGMA_TOKEN, see references/design-review.md):
  figma check <project-dir>                    Check the token works (prints the Figma account name only)
  figma link  <project-dir> --file <figma-url> Remember which Figma file holds the design rounds
  figma pull  <project-dir>                    Add the file's open comments as notes (pinned frame, page = round)
  figma reply <project-dir>                    Post each answered note's reply under its Figma comment

Mockups: docs/nomsmin/mockups/v1/home.html (or .png/.jpg/.webp). Notes: docs/nomsmin/design-feedback.json.`;

if (!cmd || flag("help") || flag("h") || cmd === "help") { console.log(USAGE); process.exit(cmd ? 0 : 1); }

const projectDir = path.resolve(positional[0] || ".");
const NM = fs.existsSync(path.join(projectDir, "docs", "nomsmin")) || !fs.existsSync(path.join(projectDir, "docs", "nodmin"))
  ? path.join(projectDir, "docs", "nomsmin") : path.join(projectDir, "docs", "nodmin");
const MOCKUPS = path.join(NM, "mockups");
const FEEDBACK = path.join(NM, "design-feedback.json");
const BLUEPRINT = path.join(NM, "blueprint.json");
const TEAM = path.join(NM, "team.json");
const HANDOFF = path.join(NM, "handoff.md");
// How the owner starts Nomsmin in each agent. Anything else is allowed; it just gets the generic line.
const AGENTS = {
  "claude-code": { name: "Claude Code", start: "/nomsmin" }, codex: { name: "Codex", start: "$nomsmin" },
  cursor: { name: "Cursor", start: "/nomsmin" }, "gemini-cli": { name: "Gemini CLI", start: "/nomsmin" },
  opencode: { name: "OpenCode", start: "/nomsmin" }, pi: { name: "Pi", start: "/nomsmin" }, hermes: { name: "Hermes", start: "/nomsmin" },
  grok: { name: "Grok Build", start: "/nomsmin" }, kimi: { name: "Kimi Code", start: "/nomsmin" }, openclaw: { name: "OpenClaw", start: "/nomsmin" },
  copilot: { name: "GitHub Copilot", start: "/nomsmin" }, any: { name: "any agent", start: "/nomsmin" },
};
const ROLE_JOBS = {
  design: "makes the mockups, reads the owner's notes, revises and answers them, until a round is approved",
  build: "builds the site from the approved round, phase by phase, with the tests and checks",
};
const IMG_EXT = [".png", ".jpg", ".jpeg", ".webp"];
const STATUSES = ["fixed", "kept", "question"];

const die = (msg) => { console.error(msg); process.exit(1); };
const today = () => new Date().toISOString().slice(0, 10);
const roundNum = (r) => Number(String(r).replace(/^v/i, "")) || 0;

function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { die(`${path.relative(projectDir, file)} isn't valid JSON: ${e.message}`); }
}

function loadFeedback() {
  const fb = readJson(FEEDBACK, null) || { nomsmin_design_feedback: 1, mode: "board", rounds: {}, approved: null };
  fb.rounds = fb.rounds && typeof fb.rounds === "object" ? fb.rounds : {};
  for (const r of Object.values(fb.rounds)) r.notes = Array.isArray(r.notes) ? r.notes : [];
  return fb;
}

function saveFeedback(fb) {
  fs.mkdirSync(NM, { recursive: true });
  fs.writeFileSync(FEEDBACK, JSON.stringify(fb, null, 2) + "\n");
  syncBlueprint(fb);
}

function listRounds() {
  if (!fs.existsSync(MOCKUPS)) return [];
  return fs.readdirSync(MOCKUPS, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^v\d+$/i.test(d.name)).map((d) => d.name.toLowerCase())
    .sort((a, b) => roundNum(a) - roundNum(b));
}

function latestRound(fb) {
  const all = new Set([...listRounds(), ...Object.keys(fb.rounds)]);
  return [...all].sort((a, b) => roundNum(a) - roundNum(b)).pop() || "v1";
}

function allNotes(fb) {
  return Object.entries(fb.rounds).flatMap(([round, r]) => r.notes.map((n) => ({ ...n, round })));
}

function openNotes(fb) { return allNotes(fb).filter((n) => !n.status || n.status === "open"); }

function nextId(fb) {
  const max = allNotes(fb).reduce((m, n) => Math.max(m, Number(String(n.id).replace(/\D/g, "")) || 0), 0);
  return `n${max + 1}`;
}

// Keep the blueprint's design card in step: mode, current round, open notes, approval.
function syncBlueprint(fb) {
  if (!fs.existsSync(BLUEPRINT)) return;
  const bp = readJson(BLUEPRINT, null);
  if (!bp || typeof bp !== "object") return;
  bp.design = bp.design && typeof bp.design === "object" ? bp.design : {};
  bp.design.review = { mode: fb.mode || "board", round: latestRound(fb), open: openNotes(fb).length, approved: fb.approved || null };
  fs.writeFileSync(BLUEPRINT, JSON.stringify(bp, null, 2) + "\n");
}

function loadTeam() {
  const t = readJson(TEAM, null) || { roles: {} };
  t.roles = t.roles && typeof t.roles === "object" ? t.roles : {};
  return t;
}
const agentName = (id) => (AGENTS[id] ? AGENTS[id].name : id);
const agentStart = (id) => (AGENTS[id] ? AGENTS[id].start : "/nomsmin (or $nomsmin in Codex)");

function pagesIn(round) {
  const dir = path.join(MOCKUPS, round);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".html") || IMG_EXT.includes(path.extname(f).toLowerCase()))
    .sort((a, b) => (a.startsWith("home") ? -1 : b.startsWith("home") ? 1 : a.localeCompare(b)))
    .map((f) => {
      const ext = path.extname(f).toLowerCase();
      const page = path.basename(f, path.extname(f));
      if (ext === ".html") return { page, file: f, kind: "html", html: fs.readFileSync(path.join(dir, f), "utf8") };
      return { page, file: f, kind: "image", src: `mockups/${round}/${f}` };
    });
}

function normaliseNote(n, round) {
  const text = String(n.text || "").trim().slice(0, 2000);
  if (!text) return null;
  const out = { id: n.id, page: String(n.page || "home"), view: n.view === "phone" ? "phone" : "desktop", text, status: "open", created: n.created || today() };
  if (typeof n.x === "number" && typeof n.y === "number") { out.x = Math.round(n.x * 1000) / 1000; out.y = Math.round(n.y * 1000) / 1000; out.unit = n.unit === "fraction" ? "fraction" : "px"; }
  if (n.target && typeof n.target === "object") out.target = { tag: String(n.target.tag || "").slice(0, 20), text: String(n.target.text || "").slice(0, 120), selector: String(n.target.selector || "").slice(0, 160) };
  out.round = round;
  return out;
}

// ---------------- commands ----------------

if (cmd === "board") {
  const fb = loadFeedback();
  const rounds = listRounds();
  if (!rounds.length) die(`No mockups yet. Put the design pages in ${path.relative(projectDir, path.join(MOCKUPS, "v1"))}/ (home.html, about.html ... or screenshots), then run board again.`);
  const round = (opt("round") || rounds[rounds.length - 1]).toLowerCase();
  if (!rounds.includes(round)) die(`No folder ${path.relative(projectDir, path.join(MOCKUPS, round))}/. Rounds found: ${rounds.join(", ")}`);
  const pages = pagesIn(round);
  if (!pages.length) die(`${path.relative(projectDir, path.join(MOCKUPS, round))}/ has no .html or image files.`);
  const bp = readJson(BLUEPRINT, null);
  const site = (bp && (bp.site || bp.meta?.site)) || path.basename(projectDir);
  const data = {
    site, round, generated: today(),
    pages,
    notes: (fb.rounds[round]?.notes || []),
    earlier: allNotes(fb).filter((n) => roundNum(n.round) < roundNum(round)),
    approved: fb.approved || null,
  };
  const out = path.join(NM, "design-review.html");
  fs.writeFileSync(out, boardHtml(data));
  const open = openNotes(fb).length;
  console.log(`Wrote ${path.relative(process.cwd(), out)} (${round}, ${pages.length} page${pages.length === 1 ? "" : "s"}${open ? `, ${open} open note${open === 1 ? "" : "s"} from earlier` : ""}).`);
  console.log("Tell the owner: open it in a browser, press \"Add notes\", click anything you'd change and type what's wrong. When you're done, press \"Export notes\" and give the file to your agent (or press \"Copy\" and paste the text in the chat).");
  process.exit(0);
}

if (cmd === "import") {
  const file = positional[1];
  if (!file) die("Usage: design-review.mjs import <project-dir> <notes.json>");
  const src = readJson(path.resolve(file), null);
  if (!src || !Array.isArray(src.notes)) die(`${file} doesn't look like exported review notes (no "notes" list).`);
  const fb = loadFeedback();
  const round = String(src.round || latestRound(fb)).toLowerCase();
  fb.rounds[round] = fb.rounds[round] || { created: today(), notes: [] };
  const have = new Set(fb.rounds[round].notes.map((n) => `${n.page}|${n.view}|${n.text}`));
  let added = 0;
  for (const raw of src.notes) {
    const n = normaliseNote({ ...raw, id: undefined }, round);
    if (!n || have.has(`${n.page}|${n.view}|${n.text}`)) continue;
    n.id = nextId(fb); delete n.round;
    fb.rounds[round].notes.push(n); have.add(`${n.page}|${n.view}|${n.text}`); added++;
  }
  saveFeedback(fb);
  console.log(`Added ${added} note${added === 1 ? "" : "s"} to ${round} (${src.notes.length - added} already there or empty).`);
  if (src.approved) console.log(`The owner pressed "Approve" on ${round}${added ? ", but also left notes: ask which they meant before approving" : ". Confirm in the chat, then run: design-review.mjs approve <project-dir> --round " + round}.`);
  process.exit(0);
}

if (cmd === "note") {
  const text = opt("text");
  if (!text) die("Usage: design-review.mjs note <project-dir> --page home --text \"What's wrong\" [--view phone] [--round v1]");
  const fb = loadFeedback();
  const round = (opt("round") || latestRound(fb)).toLowerCase();
  fb.rounds[round] = fb.rounds[round] || { created: today(), notes: [] };
  const n = normaliseNote({ page: opt("page", "home"), view: opt("view", "desktop"), text }, round);
  n.id = nextId(fb); delete n.round;
  fb.rounds[round].notes.push(n);
  saveFeedback(fb);
  console.log(`Added ${n.id} to ${round}: ${n.page} (${n.view}): ${n.text}`);
  process.exit(0);
}

if (cmd === "answer") {
  const id = positional[1];
  const status = opt("status");
  const reply = opt("reply", "");
  if (!id || !STATUSES.includes(status)) die("Usage: design-review.mjs answer <project-dir> <note-id> --status fixed|kept|question --reply \"Fixed in v2: ...\"");
  if (status !== "fixed" && !reply.trim()) die(`A "${status}" answer needs --reply saying why, in one plain sentence.`);
  const fb = loadFeedback();
  const note = Object.values(fb.rounds).flatMap((r) => r.notes).find((n) => n.id === id);
  if (!note) die(`No note ${id}. Run status to see the ids.`);
  note.status = status; note.reply = reply.trim(); note.answered = today();
  saveFeedback(fb);
  console.log(`${id}: ${status}${reply ? ` (${reply.trim()})` : ""}`);
  process.exit(0);
}

if (cmd === "status") {
  const fb = loadFeedback();
  const notes = allNotes(fb);
  const open = openNotes(fb);
  const summary = { mode: fb.mode || "board", round: latestRound(fb), rounds: listRounds(), notes: notes.length, open: open.length, questions: notes.filter((n) => n.status === "question").length, approved: fb.approved || null };
  if (flag("json")) { console.log(JSON.stringify({ ...summary, open_notes: open }, null, 2)); process.exit(0); }
  console.log(`Design review: ${summary.mode}, current round ${summary.round}${summary.rounds.length ? ` (mockups: ${summary.rounds.join(", ")})` : " (no mockups yet)"}`);
  if (fb.figma) console.log(`Figma file: ${fb.figma.url}${fb.figma.pulled ? ` (comments last pulled ${fb.figma.pulled})` : ""}`);
  console.log(fb.approved ? `Approved: ${fb.approved.round} on ${fb.approved.date}. Build from ${fb.mode === "figma" && fb.figma ? `the "${fb.approved.round}" page in Figma` : `docs/nomsmin/mockups/${fb.approved.round}/`}.` : "Not approved yet.");
  console.log(`${notes.length} note${notes.length === 1 ? "" : "s"}, ${open.length} open.`);
  for (const n of open) console.log(`  ${n.id} [${n.round}] ${n.page} (${n.view})${n.target?.text ? `, near "${n.target.text.slice(0, 50)}"` : ""}: ${n.text}`);
  for (const n of notes.filter((x) => x.status === "question")) console.log(`  ${n.id} waiting on the owner: ${n.reply}`);
  process.exit(0);
}

if (cmd === "approve") {
  const fb = loadFeedback();
  const round = (opt("round") || latestRound(fb)).toLowerCase();
  if (fb.mode === "figma" ? !/^v\d+$/.test(round) : !listRounds().includes(round)) die(fb.mode === "figma" ? `"${round}" isn't a round name (v1, v2 ...).` : `No mockups for ${round} in ${path.relative(projectDir, MOCKUPS)}/.`);
  const open = openNotes(fb);
  if (open.length && !flag("force")) die(`${open.length} note${open.length === 1 ? " is" : "s are"} still open (${open.map((n) => n.id).join(", ")}). Answer them first with "answer", or pass --force if the owner said to approve anyway.`);
  fb.approved = { round, date: today(), ...(open.length ? { open_at_approval: open.map((n) => n.id) } : {}) };
  saveFeedback(fb);
  const src = fb.mode === "figma" && fb.figma ? `the "${round}" page of ${fb.figma.url}` : `docs/nomsmin/mockups/${round}/`;
  console.log(`Approved ${round} on ${fb.approved.date}. Record it in decisions.md (design_review: approved ${round}), then build from ${src}.`);
  const team = loadTeam();
  if (team.roles.build && team.roles.design && team.roles.build !== team.roles.design) console.log(`The build belongs to ${agentName(team.roles.build)}. Next: design-review.mjs handoff <project-dir> --to build`);
  process.exit(0);
}

if (cmd === "team") {
  const team = loadTeam();
  const sets = [];
  if (opt("design")) sets.push(["design", opt("design")]);
  if (opt("build")) sets.push(["build", opt("build")]);
  argv.forEach((a, i) => { if (a === "--set" && argv[i + 1]) { const [role, agent] = argv[i + 1].split("="); if (role && agent) sets.push([role.trim(), agent.trim()]); else die(`--set needs role=agent, e.g. --set review=cursor`); } });
  for (const [role, agent] of sets) {
    const id = agent.toLowerCase();
    if (!/^[a-z0-9][a-z0-9 ._-]{0,40}$/.test(id)) die(`"${agent}" isn't a usable agent name.`);
    team.roles[role] = id;
    if (!AGENTS[id]) console.log(`Note: "${id}" isn't one of ${Object.keys(AGENTS).join(", ")}. Kept as typed.`);
  }
  if (sets.length) { team.updated = today(); fs.mkdirSync(NM, { recursive: true }); fs.writeFileSync(TEAM, JSON.stringify(team, null, 2) + "\n"); }
  const roles = Object.entries(team.roles);
  if (!roles.length) { console.log("No team set: one agent does everything (the default). Example: team <project-dir> --design gemini-cli --build claude-code"); process.exit(0); }
  console.log("Team:");
  for (const [role, id] of roles) console.log(`  ${role}: ${agentName(id)}${ROLE_JOBS[role] ? ` (${ROLE_JOBS[role]})` : ""}`);
  process.exit(0);
}

if (cmd === "handoff") {
  const to = opt("to");
  if (!to) die("Usage: design-review.mjs handoff <project-dir> --to build   (or --to design, or any role in team.json)");
  const team = loadTeam();
  const fb = loadFeedback();
  const agent = team.roles[to] || "any";
  const open = openNotes(fb);
  const round = fb.approved ? fb.approved.round : latestRound(fb);
  if (to === "build" && !fb.approved) die(`Nothing is approved yet, so the build can't start. Finish the design rounds first (${open.length} open note${open.length === 1 ? "" : "s"}).`);
  const from = Object.entries(team.roles).find(([r, a]) => r !== to && a !== agent);
  const lines = [
    `# Handoff: ${to}`, "",
    `- **To:** ${agentName(agent)} (${to}${ROLE_JOBS[to] ? `: ${ROLE_JOBS[to]}` : ""})`,
    from ? `- **From:** ${agentName(from[1])} (${from[0]})` : null,
    `- **Written:** ${today()}`,
    fb.mode === "figma" && fb.figma
      ? `- **Design round:** ${round}${fb.approved ? ` (approved ${fb.approved.date})` : ""}: the "${round}" page of ${fb.figma.url}`
      : `- **Design round:** ${round}${fb.approved ? ` (approved ${fb.approved.date})` : ""} in \`docs/nomsmin/mockups/${round}/\``,
    `- **Notes:** ${allNotes(fb).length} in total, ${open.length} open`, "",
    "## Read first", "",
    "1. `docs/nomsmin/session-brief.md` if it exists, then `progress.md` and `decisions.md`.",
    "2. `docs/nomsmin/blueprint.json`: the `brand` tokens and `design` (chosen direction, `review`).",
    fb.mode === "figma" && fb.figma
      ? `3. The "${round}" page in Figma (through the Figma MCP: screenshots and design context per frame) and \`design-feedback.json\` (what the owner asked for and how each note was answered).`
      : `3. The mockups in \`docs/nomsmin/mockups/${round}/\` and \`design-feedback.json\` (what the owner asked for and how each note was answered).`,
    "",
    "## Do next", "",
    to === "build"
      ? `Build from the approved round, starting at the current phase in \`progress.md\`. The mockups are the visual target, not code to copy: use \`theme.css\` tokens and real components, and compare each built page with the approved round (\`references/design-review.md\`, Building from the approved round). A design change the owner asks for now goes back to the design role as a new round.`
      : `Continue the design rounds: answer the open notes, make the next round, run \`board\`, and hand back with \`handoff --to build\` once the owner approves.`,
    open.length ? ["", "## Open notes", "", ...open.map((n) => `- ${n.id} [${n.round}] ${n.page} (${n.view}): ${n.text}`)].join("\n") : null,
    "", "## Rules that travel with the work", "",
    "Nomsmin's ten safety rules and the owner's locked choices apply to every agent on the team. Don't redo a step another role finished; if something looks wrong, say so to the owner instead of quietly changing it.",
    "",
  ].filter((l) => l !== null);
  fs.writeFileSync(HANDOFF, lines.join("\n"));
  console.log(`Wrote ${path.relative(process.cwd(), HANDOFF)}.`);
  console.log(`Tell the owner: open ${agentName(agent)} in this project folder and type: ${agentStart(agent)} continue from docs/nomsmin/handoff.md`);
  process.exit(0);
}

if (cmd === "figma") { await figmaCommand(sub); process.exit(0); }

die(`Unknown command "${cmd}".\n\n${USAGE}`);

// ---------------- Figma comments (REST API, built-in fetch) ----------------

function figmaKey(input) {
  const s = String(input || "").trim();
  const m = s.match(/figma\.com\/(?:design|file|board|proto)\/([A-Za-z0-9]{10,64})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9]{10,64}$/.test(s)) return s;
  return null;
}

async function figmaApi(method, apiPath, body) {
  const token = process.env.FIGMA_TOKEN;
  if (!token) die("No FIGMA_TOKEN. The owner makes one in Figma: Settings > Security > Personal access tokens, with File content (read) and Comments (read and write). Then: export FIGMA_TOKEN=... in this terminal, or add it to .env.local (never commit it).");
  const base = (process.env.FIGMA_API || "https://api.figma.com").replace(/\/$/, "");
  let res;
  try {
    res = await fetch(base + apiPath, { method, headers: { "X-Figma-Token": token, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
  } catch (e) { die(`Couldn't reach Figma (${e.name === "TimeoutError" ? "timed out" : e.message}).`); }
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  if (res.status === 401 || res.status === 403) die(`Figma said no (${res.status}). The token may have expired, be missing the Comments or File content scope, or this account can't open the file. Make a new token and try again.`);
  if (res.status === 404) die("Figma can't find that file. Check the link, and that the token's account can open it.");
  if (res.status === 429) die("Figma's rate limit was hit. Wait a minute and run it again.");
  if (!res.ok) die(`Figma answered ${res.status}: ${(json && (json.err || json.message)) || text.slice(0, 200)}`);
  return json || {};
}

async function figmaCommand(which) {
  const fb = loadFeedback();
  if (which === "check") {
    const me = await figmaApi("GET", "/v1/me");
    console.log(`Token works: signed in to Figma as ${me.handle || "an account"}.`);
    return;
  }
  if (which === "link") {
    const key = figmaKey(opt("file"));
    if (!key) die("Usage: design-review.mjs figma link <project-dir> --file https://www.figma.com/design/<key>/<name>");
    fb.mode = "figma";
    fb.figma = { fileKey: key, url: String(opt("file")).startsWith("http") ? String(opt("file")).split("?")[0] : `https://www.figma.com/design/${key}`, linked: today() };
    saveFeedback(fb);
    console.log(`Linked Figma file ${key}. Name each round's page in Figma "v1", "v2" ... so notes land in the right round.`);
    return;
  }
  const key = fb.figma && fb.figma.fileKey;
  if (!key) die("No Figma file linked yet. Run: design-review.mjs figma link <project-dir> --file <figma-url>");
  if (which === "pull") {
    const [file, com] = [await figmaApi("GET", `/v1/files/${key}?depth=2`), await figmaApi("GET", `/v1/files/${key}/comments`)];
    const me = await figmaApi("GET", "/v1/me").catch(() => ({}));
    // page and top-level frame for every frame id, so a pin says "v2 > Home (desktop)"
    const where = new Map();
    for (const pg of file.document?.children || []) {
      where.set(pg.id, { page: pg.name, frame: null });
      for (const fr of pg.children || []) where.set(fr.id, { page: pg.name, frame: fr.name });
    }
    const comments = Array.isArray(com.comments) ? com.comments : [];
    const roots = comments.filter((c) => !c.parent_id && !c.resolved_at && (!me.id || c.user?.id !== me.id));
    const known = new Set(allNotes(fb).map((n) => n.figma_comment_id).filter(Boolean));
    const nodeIds = [...new Set(roots.map((c) => c.client_meta?.node_id).filter((id) => id && !where.has(id)))];
    const names = new Map();
    if (nodeIds.length) {
      const nodes = await figmaApi("GET", `/v1/files/${key}/nodes?ids=${encodeURIComponent(nodeIds.slice(0, 200).join(","))}&depth=1`).catch(() => ({}));
      for (const [id, v] of Object.entries(nodes.nodes || {})) if (v?.document) names.set(id, v.document.name);
    }
    let added = 0;
    for (const c of roots) {
      if (known.has(c.id)) continue;
      const nodeId = c.client_meta?.node_id || null;
      const loc = (nodeId && where.get(nodeId)) || null;
      const round = loc && /^v\d+$/i.test(loc.page.trim()) ? loc.page.trim().toLowerCase() : latestRound(fb);
      const frame = loc?.frame || names.get(nodeId) || "";
      const followUps = comments.filter((r) => r.parent_id === c.id && (!me.id || r.user?.id !== me.id)).map((r) => r.message);
      const n = normaliseNote({ page: frame ? frame.replace(/\s*[([].*$/, "").trim().toLowerCase().replace(/\s+/g, "-") || "home" : "home", view: /phone|mobile|390/i.test(frame) ? "phone" : "desktop", text: [c.message, ...followUps].join(" / follow-up: ") }, round);
      if (!n) continue;
      n.id = nextId(fb); delete n.round;
      Object.assign(n, { source: "figma", figma_comment_id: c.id, figma_node_id: nodeId, frame: frame || null, author: c.user?.handle || null });
      fb.rounds[round] = fb.rounds[round] || { created: today(), notes: [] };
      fb.rounds[round].notes.push(n); added++;
    }
    fb.figma.pulled = today();
    saveFeedback(fb);
    console.log(`Pulled ${added} new comment${added === 1 ? "" : "s"} from Figma (${roots.length} open in the file).`);
    for (const n of openNotes(fb).filter((x) => x.source === "figma")) console.log(`  ${n.id} [${n.round}] ${n.frame || n.page}${n.figma_node_id ? ` (node ${n.figma_node_id})` : ""}: ${n.text}`);
    return;
  }
  if (which === "reply") {
    const todo = Object.values(fb.rounds).flatMap((r) => r.notes).filter((n) => n.figma_comment_id && n.status && n.status !== "open" && !n.replied);
    let sent = 0;
    for (const n of todo) {
      const label = n.status === "fixed" ? "Fixed" : n.status === "kept" ? "Kept" : "Question";
      const msg = n.reply ? (/^(fixed|kept|question)\b/i.test(n.reply) ? n.reply : `${label}: ${n.reply}`) : `${label}.`;
      await figmaApi("POST", `/v1/files/${key}/comments`, { message: msg, comment_id: n.figma_comment_id });
      n.replied = today(); sent++;
    }
    saveFeedback(fb);
    console.log(sent ? `Replied to ${sent} Figma comment${sent === 1 ? "" : "s"}. The owner resolves them in Figma (Figma's API can't).` : "Nothing new to reply to. Answer notes first with: design-review.mjs answer <project-dir> <id> --status fixed --reply \"...\"");
    return;
  }
  die("Usage: design-review.mjs figma check|link|pull|reply <project-dir> ...");
}

// ---------------- the review page ----------------

function boardHtml(data) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Design review · ${esc(data.site)} · ${esc(data.round)}</title>
<style>
:root{--bg:#fff;--fg:#0a0a0a;--muted:#6b6b6b;--line:#ececec;--soft:#f6f6f6;--accent:#1f4bff;--ok:#0a7a3d;--warn:#b45309}
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{font:14px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--fg);background:var(--soft);display:grid;grid-template-rows:auto 1fr;height:100vh}
header{display:flex;gap:12px;align-items:center;padding:10px 16px;background:var(--bg);border-bottom:1px solid var(--line);flex-wrap:wrap}
header h1{font-size:15px;margin:0 8px 0 0}header .round{font:600 12px ui-monospace,monospace;background:var(--fg);color:#fff;padding:2px 8px;border-radius:99px}
.sp{flex:1}button{font:inherit;border:1px solid var(--line);background:var(--bg);color:var(--fg);padding:7px 12px;border-radius:8px;cursor:pointer;min-height:36px}
button:hover{border-color:#cfcfcf}button.on{background:var(--accent);border-color:var(--accent);color:#fff}button.primary{background:var(--fg);color:#fff;border-color:var(--fg)}
button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.seg button{border:0;border-radius:0}
main{display:grid;grid-template-columns:180px 1fr 320px;min-height:0}
nav,aside{background:var(--bg);overflow:auto;min-height:0}nav{border-right:1px solid var(--line);padding:12px}aside{border-left:1px solid var(--line);padding:12px}
nav button{display:block;width:100%;text-align:left;margin-bottom:6px}nav button .c{float:right;color:var(--muted);font-size:12px}nav button.on .c{color:#fff}
.stage{overflow:auto;padding:24px;min-height:0}.hint{color:var(--muted);font-size:13px;margin:0 0 12px}
.frame-wrap{position:relative;margin:0 auto;transform-origin:top left;background:#fff;box-shadow:0 1px 0 var(--line),0 8px 30px rgba(0,0,0,.06)}
.frame-wrap iframe{display:block;border:0;width:100%}.frame-wrap img{display:block;width:100%}
.layer{position:absolute;inset:0;pointer-events:none}.adding .layer{pointer-events:auto;cursor:crosshair}
.pin{position:absolute;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:var(--accent);color:#fff;font:700 12px/28px ui-sans-serif,system-ui;text-align:center;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25);pointer-events:auto;cursor:pointer}
.pin.saved{background:var(--fg)}.pin.hl{transform:scale(1.25)}
.pop{position:absolute;z-index:5;width:280px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px;box-shadow:0 10px 30px rgba(0,0,0,.15);pointer-events:auto}
.pop textarea{width:100%;min-height:80px;font:inherit;border:1px solid var(--line);border-radius:8px;padding:8px;resize:vertical}.pop .row{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
aside h2{font-size:13px;margin:4px 0 8px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.note{border:1px solid var(--line);border-radius:10px;padding:10px;margin-bottom:8px;cursor:pointer}.note.hl{border-color:var(--accent)}
.note .meta{font-size:12px;color:var(--muted);display:flex;gap:6px;align-items:center}.note .n{font-weight:700;color:var(--fg)}
.note p{margin:6px 0 0}.note .del{margin-left:auto;padding:2px 8px;min-height:0;font-size:12px}
.tag{font-size:11px;padding:1px 6px;border-radius:99px;background:var(--soft)}.tag.fixed{color:var(--ok)}.tag.kept,.tag.question{color:var(--warn)}
.reply{margin-top:6px;font-size:13px;border-left:2px solid var(--line);padding-left:8px}
.empty{color:var(--muted);font-size:13px}.banner{padding:8px 16px;background:#e9fbef;color:var(--ok);font-size:13px}
dialog{border:1px solid var(--line);border-radius:12px;max-width:560px;width:90vw}dialog textarea{width:100%;min-height:220px;font:12px ui-monospace,monospace}
@media (max-width:900px){main{grid-template-columns:1fr}nav,aside{border:0;max-height:none}.stage{padding:12px}}
@media (prefers-reduced-motion:no-preference){.pin{transition:transform .15s}}
</style></head><body>
<header>
  <h1>Design review · ${esc(data.site)}</h1><span class="round">${esc(data.round)}</span>
  <div class="seg" role="group" aria-label="Screen size"><button id="vDesk" class="on">Desktop</button><button id="vPhone">Phone</button></div>
  <button id="add">Add notes</button>
  <span class="sp"></span>
  <button id="copy">Copy</button><button id="export">Export notes</button><button id="approve" class="primary">Approve this round</button>
</header>
<main>
  <nav aria-label="Pages"></nav>
  <section class="stage"><p class="hint" id="hint"></p><div id="holder"></div></section>
  <aside aria-label="Notes"></aside>
</main>
<dialog id="dlg"><p style="margin-top:0">Paste this in the chat with your agent:</p><textarea id="dlgText" readonly></textarea><p style="text-align:right;margin-bottom:0"><button id="dlgClose">Close</button></p></dialog>
<script>
const D = ${json};
const KEY = "nomsmin-review:" + D.site + ":" + D.round;
const WIDTH = { desktop: 1440, phone: 390 };
let view = "desktop", page = D.pages[0].page, adding = false, hl = null;
let mine = []; try { mine = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) {}
let approved = localStorage.getItem(KEY + ":approved") === "1";
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const save = () => { localStorage.setItem(KEY, JSON.stringify(mine)); localStorage.setItem(KEY + ":approved", approved ? "1" : "0"); };
const SAVED = D.notes.map((n) => ({ ...n, saved: true }));
const notesHere = () => [...SAVED, ...mine].filter((n) => n.page === page && n.view === view);

function renderNav() {
  $("nav").innerHTML = D.pages.map((p) => {
    const c = [...D.notes, ...mine].filter((n) => n.page === p.page).length;
    return '<button data-p="' + esc(p.page) + '" class="' + (p.page === page ? "on" : "") + '">' + esc(p.page) + (c ? '<span class="c">' + c + "</span>" : "") + "</button>";
  }).join("");
  $("nav").querySelectorAll("button").forEach((b) => b.onclick = () => { page = b.dataset.p; render(); });
}

function renderAside() {
  const here = notesHere();
  const mineAll = mine.map((n, i) => ({ n, i }));
  let h = "<h2>This page · " + view + "</h2>";
  h += here.length ? here.map((n) => {
    const i = mine.indexOf(n);
    return '<div class="note' + (hl === n ? " hl" : "") + '" data-k="' + (n.saved ? "s:" + n.id : "m:" + i) + '"><div class="meta"><span class="n">' + esc(n.saved ? n.id : "#" + (i + 1)) + "</span>" + (n.target && n.target.text ? "near “" + esc(n.target.text.slice(0, 40)) + "”" : "") + (n.saved ? '<span class="tag">sent</span>' : '<button class="del" data-i="' + i + '">Delete</button>') + "</div><p>" + esc(n.text) + "</p></div>";
  }).join("") : '<p class="empty">No notes here yet. Press “Add notes”, then click the spot you want changed.</p>';
  const otherMine = mineAll.filter(({ n }) => !(n.page === page && n.view === view));
  if (otherMine.length) h += "<h2>Your other notes</h2>" + otherMine.map(({ n, i }) => '<div class="note"><div class="meta"><span class="n">#' + (i + 1) + "</span>" + esc(n.page) + " · " + n.view + "</div><p>" + esc(n.text) + "</p></div>").join("");
  if (D.earlier.length) h += "<h2>Earlier rounds</h2>" + D.earlier.map((n) => '<div class="note"><div class="meta"><span class="n">' + esc(n.id) + "</span>" + esc(n.round) + " · " + esc(n.page) + '<span class="tag ' + esc(n.status || "open") + '">' + esc(n.status || "open") + "</span></div><p>" + esc(n.text) + "</p>" + (n.reply ? '<div class="reply">' + esc(n.reply) + "</div>" : "") + "</div>").join("");
  $("aside").innerHTML = h;
  $("aside").querySelectorAll(".del").forEach((b) => b.onclick = (e) => { e.stopPropagation(); mine.splice(Number(b.dataset.i), 1); save(); render(); });
  $("aside").querySelectorAll(".note[data-k]").forEach((el) => el.onclick = () => {
    const [t, v] = el.dataset.k.split(":");
    hl = t === "s" ? notesHere().find((n) => n.saved && n.id === v) : mine[Number(v)];
    renderPins(); renderAside();
    const pin = document.querySelector(".pin.hl"); if (pin) pin.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}

let wrap, layer, scale = 1, frameDoc = null;
function renderStage() {
  const p = D.pages.find((x) => x.page === page);
  const holder = $("#holder");
  const w = WIDTH[view];
  holder.innerHTML = "";
  wrap = document.createElement("div"); wrap.className = "frame-wrap"; wrap.style.width = w + "px";
  layer = document.createElement("div"); layer.className = "layer";
  frameDoc = null;
  if (p.kind === "html") {
    const f = document.createElement("iframe");
    f.title = "Design: " + p.page; f.setAttribute("scrolling", "no"); f.style.height = "1200px";
    const base = '<base href="mockups/' + D.round + '/">';
    f.srcdoc = /<head[^>]*>/i.test(p.html) ? p.html.replace(/<head([^>]*)>/i, "<head$1>" + base) : base + p.html;
    const size = () => { try { const d = f.contentDocument; if (!d) return; frameDoc = d; const h = Math.max(d.documentElement.scrollHeight, d.body ? d.body.scrollHeight : 0); if (h) f.style.height = h + "px"; fit(); } catch (e) {} };
    f.onload = () => { size(); setTimeout(size, 600); setTimeout(size, 2000); };
    wrap.appendChild(f);
  } else {
    const img = document.createElement("img"); img.alt = "Design: " + p.page; img.src = p.src; img.onload = fit; wrap.appendChild(img);
  }
  wrap.appendChild(layer); holder.appendChild(wrap);
  layer.onclick = onLayerClick;
  fit();
  $("#hint").textContent = adding ? "Click the spot you want changed, then type what's wrong. Press “Add notes” again to scroll and look around." : "Look around first. Press “Add notes” to start marking.";
}

function fit() {
  if (!wrap) return;
  const avail = $(".stage").clientWidth - 48;
  scale = Math.min(1, avail / WIDTH[view]);
  wrap.style.transform = "scale(" + scale + ")";
  const h = wrap.offsetHeight;
  $("#holder").style.height = h * scale + "px";
  $("#holder").style.width = WIDTH[view] * scale + "px"; $("#holder").style.margin = "0 auto";
  renderPins();
}

function isImage() { return D.pages.find((x) => x.page === page).kind === "image"; }

function renderPins() {
  if (!layer) return;
  layer.querySelectorAll(".pin").forEach((p) => p.remove());
  const H = wrap.offsetHeight;
  notesHere().forEach((n, i) => {
    if (typeof n.x !== "number") return;
    const el = document.createElement("div");
    el.className = "pin" + (n.saved ? " saved" : "") + (hl === n ? " hl" : "");
    const idx = mine.indexOf(n);
    el.textContent = n.saved ? String(n.id).replace(/^n/, "") : String(idx + 1);
    el.style.left = n.x * 100 + "%";
    el.style.top = (n.unit === "fraction" ? n.y * H : n.y) + "px";
    el.title = n.text;
    el.onclick = (e) => { e.stopPropagation(); hl = n; renderPins(); renderAside(); };
    layer.appendChild(el);
  });
}

function targetAt(x, y) {
  try {
    if (!frameDoc) return null;
    const el = frameDoc.elementFromPoint(x, y);
    if (!el || el === frameDoc.body || el === frameDoc.documentElement) return null;
    const path = []; let e = el;
    for (let k = 0; e && e.nodeType === 1 && k < 4 && e !== frameDoc.body; k++, e = e.parentElement) {
      let s = e.tagName.toLowerCase();
      if (e.id) { s += "#" + e.id; path.unshift(s); break; }
      const c = [...e.classList].slice(0, 2).join("."); if (c) s += "." + c;
      path.unshift(s);
    }
    return { tag: el.tagName.toLowerCase(), text: (el.innerText || el.getAttribute("alt") || el.getAttribute("aria-label") || "").replace(/\\s+/g, " ").trim().slice(0, 120), selector: path.join(" > ") };
  } catch (e) { return null; }
}

function onLayerClick(e) {
  if (!adding || e.target !== layer) return;
  const r = layer.getBoundingClientRect();
  const px = (e.clientX - r.left) / scale, py = (e.clientY - r.top) / scale;
  const W = WIDTH[view], H = wrap.offsetHeight;
  const img = isImage();
  const draft = { page, view, x: px / W, y: img ? py / H : py, unit: img ? "fraction" : "px", target: img ? null : targetAt(px, py) };
  const old = layer.querySelector(".pop"); if (old) old.remove();
  const pop = document.createElement("div"); pop.className = "pop";
  pop.style.left = Math.min(px, W - 300) + "px"; pop.style.top = py + 16 + "px";
  pop.innerHTML = (draft.target && draft.target.text ? '<div class="meta" style="font-size:12px;color:#6b6b6b;margin-bottom:6px">Near “' + esc(draft.target.text.slice(0, 50)) + "”</div>" : "") + '<textarea aria-label="What should change?" placeholder="What should change? e.g. Make this button bigger and green"></textarea><div class="row"><button data-a="x">Cancel</button><button data-a="s" class="primary">Save note</button></div>';
  layer.appendChild(pop);
  const ta = pop.querySelector("textarea"); ta.focus();
  pop.onclick = (ev) => ev.stopPropagation();
  pop.querySelector('[data-a="x"]').onclick = () => pop.remove();
  const commit = () => { const t = ta.value.trim(); if (!t) return pop.remove(); mine.push({ ...draft, text: t, created: new Date().toISOString().slice(0, 10) }); save(); pop.remove(); hl = mine[mine.length - 1]; render(); };
  pop.querySelector('[data-a="s"]').onclick = commit;
  ta.onkeydown = (ev) => { if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) commit(); if (ev.key === "Escape") pop.remove(); };
}

function exportData() { return { nomsmin_design_notes: 1, site: D.site, round: D.round, approved, exported: new Date().toISOString(), notes: mine }; }
function asText() {
  const lines = ["Design notes for " + D.site + ", round " + D.round + (approved ? " (I approve this round" + (mine.length ? " after these changes" : "") + ")" : "") + ":"];
  mine.forEach((n, i) => lines.push((i + 1) + ". " + n.page + " (" + n.view + ")" + (n.target && n.target.text ? ", near “" + n.target.text.slice(0, 60) + "”" : "") + ": " + n.text));
  lines.push("", "Notes file for the agent:", JSON.stringify(exportData()));
  return lines.join("\\n");
}

$("#vDesk").onclick = () => { view = "desktop"; $("#vDesk").classList.add("on"); $("#vPhone").classList.remove("on"); render(); };
$("#vPhone").onclick = () => { view = "phone"; $("#vPhone").classList.add("on"); $("#vDesk").classList.remove("on"); render(); };
$("#add").onclick = () => { adding = !adding; $("#add").classList.toggle("on", adding); $("#add").textContent = adding ? "Adding notes…" : "Add notes"; document.body.classList.toggle("adding", adding); renderStage(); };
$("#export").onclick = () => {
  const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "design-notes-" + D.round + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("#copy").onclick = async () => { const t = asText(); try { await navigator.clipboard.writeText(t); $("#copy").textContent = "Copied"; setTimeout(() => $("#copy").textContent = "Copy", 1500); } catch (e) { $("#dlgText").value = t; $("#dlg").showModal(); $("#dlgText").select(); } };
$("#dlgClose").onclick = () => $("#dlg").close();
$("#approve").onclick = () => { approved = !approved; save(); paintApprove(); };
function paintApprove() { $("#approve").textContent = approved ? "Approved ✓ (click to undo)" : "Approve this round"; }
window.addEventListener("resize", fit);
function render() { renderNav(); renderStage(); renderAside(); paintApprove(); }
if (D.approved) { const b = document.createElement("div"); b.className = "banner"; b.textContent = "Approved: " + D.approved.round + " on " + D.approved.date + ". The build uses this round."; document.body.insertBefore(b, document.querySelector("main")); document.body.style.gridTemplateRows = "auto auto 1fr"; }
render();
</script></body></html>
`;
}
