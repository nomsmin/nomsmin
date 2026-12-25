#!/usr/bin/env node
// Nomsmin style library: list, validate, pick (design dice), save and feedback.
// Node 18+, zero dependencies. Styles live in ../styles/*.json; approved designs a user
// saves go to their own machine (~/.nomsmin/styles), never anywhere else.
//
//   node styles.mjs list [--tag gym]
//   node styles.mjs show style-004
//   node styles.mjs ingredients [--kind motion]      node styles.mjs ingredient cursor-spotlight
//   node styles.mjs validate [file.json ...]         (no files: the whole library)
//   node styles.mjs pick --tags gym,fitness,dark [--n 3] [--seed text] [--project <dir>] [--json] [--no-history]
//   node styles.mjs save <project-dir>               (copies docs/nomsmin/style.json into your local library)
//   node styles.mjs feedback <project-dir> --rating 1-5 [--comment "..."] [--json]
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const LIB = path.join(here, "..", "styles");
const HOME = process.env.NOMSMIN_HOME || path.join(os.homedir(), ".nomsmin");
const LOCAL = path.join(HOME, "styles");
const HISTORY = path.join(HOME, "style-history.json");
const LEARNING = path.join(HOME, "style-learning.json");
const REPO_ISSUES = "https://github.com/nomsmin/nomsmin/issues/new";

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); if (i === -1) return dflt; const v = args[i + 1]; return v === undefined || v.startsWith("--") ? true : v; };
const flag = (name) => args.includes(`--${name}`);
const positional = args.slice(1).filter((a, i, all) => !a.startsWith("--") && !(i > 0 && all[i - 1].startsWith("--") && !["--json", "--no-history"].includes(all[i - 1])));
const readJSON = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const die = (msg, code = 1) => { console.error(msg); process.exit(code); };

const SHAPES = ["sharp", "rounded", "soft"];
const BASES = ["light", "dark", "grey"];
const DISPLAYS = ["tight-grotesk", "display-sans", "condensed-caps", "grotesk-plus-serif", "serif-editorial", "mono"];
const SECTION_FIELDS = ["layout", "media", "type", "motion", "interaction"];

function ingredients() { return readJSON(path.join(LIB, "ingredients.json")).ingredients; }
function styleFiles(dir) { return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^(style-\d{3,}|local-[a-z0-9-]+)\.json$/.test(f)).sort().map((f) => path.join(dir, f)) : []; }
function loadStyles({ local = true } = {}) {
  const out = [];
  for (const f of [...styleFiles(LIB), ...(local ? styleFiles(LOCAL) : [])]) {
    try { out.push({ ...readJSON(f), _file: f, _local: f.startsWith(LOCAL) }); } catch { /* skipped by validate */ }
  }
  return out;
}

// ---------- validate ----------
function validateStyle(s, file, ingIds) {
  const e = [];
  const name = file ? path.basename(file, ".json") : s.id;
  if (!/^(style-\d{3,}|local-[a-z0-9-]+)$/.test(s.id || "")) e.push(`id "${s.id}" must look like style-001 (library) or local-my-name (your machine)`);
  else if (file && name !== s.id) e.push(`file name ${name}.json doesn't match id ${s.id}`);
  if (!s.name) e.push("missing name");
  if (!["active", "retired"].includes(s.status)) e.push(`status must be active or retired`);
  const tags = s.tags || [];
  if (!Array.isArray(tags) || tags.length < 6 || tags.length > 15) e.push(`needs 6 to 15 tags (has ${tags.length || 0}); aim for about 10`);
  for (const t of tags) if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t)) e.push(`tag "${t}" must be lowercase words joined by hyphens`);
  if (new Set(tags).size !== tags.length) e.push("duplicate tags");
  if (!s.mood) e.push("missing mood (one or two sentences)");
  if (!Array.isArray(s.sources) || !s.sources.length || s.sources.some((x) => !/^https?:\/\//.test(x.url || ""))) e.push("sources must list at least one { url, note } it was studied from");
  const cp = s.color_pattern || {};
  if (!BASES.includes(cp.base)) e.push(`color_pattern.base must be one of ${BASES.join(", ")}`);
  if (!Array.isArray(cp.accent_use) || !cp.accent_use.length) e.push("color_pattern.accent_use must say where the accent goes");
  if (/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(JSON.stringify(s))) e.push("styles describe colour roles, never colour codes: the site's own brand colours are used");
  if (/\bTODO\b/.test(JSON.stringify(s))) e.push("still has TODO placeholders: fill them from what you studied");
  if (!SHAPES.includes(s.shape)) e.push(`shape must be one of ${SHAPES.join(", ")}`);
  if (!DISPLAYS.includes(s.type?.display)) e.push(`type.display must be one of ${DISPLAYS.join(", ")}`);
  const secs = s.sections || {};
  if (!secs.hero) e.push("sections.hero is required");
  for (const [k, v] of Object.entries(secs)) {
    for (const f of SECTION_FIELDS) if (!v || typeof v[f] !== "string" || !v[f].trim()) e.push(`sections.${k}.${f} is missing`);
    for (const u of v?.uses || []) if (!ingIds.has(u)) e.push(`sections.${k} uses unknown ingredient "${u}" (add it to styles/ingredients.json first)`);
  }
  if (Object.keys(secs).length < 4) e.push("describe at least 4 sections (hero plus 3)");
  if (!Array.isArray(s.signature) || !s.signature.length) e.push("signature needs at least one element");
  if (!Array.isArray(s.motion?.reveals) || s.motion.reveals.length < 2) e.push("motion.reveals needs at least 2 different reveals");
  for (const r of [...(s.motion?.reveals || []), ...(s.motion?.hovers || [])]) if (!ingIds.has(r)) e.push(`motion uses unknown ingredient "${r}"`);
  if (!Array.isArray(s.human_touches) || !s.human_touches.length) e.push("human_touches needs at least one");
  if (!Array.isArray(s.donts) || s.donts.length < 2) e.push("donts needs at least 2");
  if (!Array.isArray(s.clashes_with)) e.push("clashes_with must be a list (it can be empty)");
  const sc = s.score;
  if (!sc || !Number.isInteger(sc.ratings) || !(sc.average === null || (typeof sc.average === "number" && sc.average >= 1 && sc.average <= 5))) e.push("score must be { ratings: whole number, average: null or 1-5 }");
  return e;
}
function cmdValidate() {
  const ing = ingredients();
  const ingIds = new Set(ing.map((i) => i.id));
  const errs = [];
  for (const i of ing) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(i.id)) errs.push(`ingredients: bad id "${i.id}"`);
    for (const f of ["kind", "name", "build", "phone", "speed", "reduced_motion"]) if (!i[f]) errs.push(`ingredients: ${i.id} has no ${f}`);
  }
  if (ingIds.size !== ing.length) errs.push("ingredients: duplicate ids");
  const files = positional.length ? positional.map((p) => path.resolve(p)) : styleFiles(LIB);
  const ids = new Map();
  for (const f of files) {
    let s;
    try { s = readJSON(f); } catch (err) { errs.push(`${path.basename(f)}: not valid JSON (${err.message})`); continue; }
    for (const m of validateStyle(s, positional.length ? null : f, ingIds)) errs.push(`${path.basename(f)}: ${m}`);
    if (ids.has(s.id)) errs.push(`${path.basename(f)}: id ${s.id} also used by ${ids.get(s.id)}`);
    ids.set(s.id, path.basename(f));
  }
  if (errs.length) { console.error(errs.join("\n")); console.error(`\n✗ ${errs.length} problem(s).`); process.exit(1); }
  console.log(`✓ ${files.length} style(s) and ${ing.length} ingredients are valid.`);
}

// ---------- design dice ----------
function hashSeed(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function readHistory() { try { return readJSON(HISTORY); } catch { return { picks: [] }; } }
function pick({ tags, n, seed, useHistory }) {
  const rand = hashSeed(seed);
  const history = useHistory ? readHistory().picks.slice(-12) : [];
  const recent = new Map();
  history.forEach((p, i) => (p.styles || []).forEach((id) => recent.set(id, (recent.get(id) || 0) + 1 + i / 12)));
  const lastTrios = new Set(history.map((p) => [...(p.styles || [])].sort().join(",")));
  const learned = useHistory ? readLearning() : { styles: {}, tags: {} };
  const active = loadStyles().filter((s) => s.status === "active");
  const matching = active.filter((s) => (s.tags || []).some((t) => tags.includes(t))).length;
  // With enough matching styles, the rest stay almost out of the roll, so a big library doesn't drown the fit.
  const offTag = matching >= n ? 0.02 : 0.3;
  const pool = active.map((s) => {
    const overlap = (s.tags || []).filter((t) => tags.includes(t)).length;
    const rated = s.score?.ratings >= 3 && s.score.average ? (s.score.average - 3) * 0.6 : 0;
    const w = Math.max(0.05, (overlap ? 1 + overlap * 3 : offTag) + rated) * learnedBoost(learned, s.id, tags) / (1 + 0.6 * (recent.get(s.id) || 0));
    return { s, overlap, w };
  });
  const matched = pool.filter((p) => p.overlap > 0).length;
  for (let attempt = 0; attempt < 40; attempt++) {
    const left = [...pool], chosen = [];
    while (chosen.length < Math.min(n, pool.length) && left.length) {
      const total = left.reduce((a, p) => a + p.w, 0);
      let r = rand() * total, idx = 0;
      while (idx < left.length - 1 && (r -= left[idx].w) > 0) idx++;
      chosen.push(left.splice(idx, 1)[0]);
    }
    const key = chosen.map((c) => c.s.id).sort().join(",");
    if ((!lastTrios.has(key) || attempt > 30) && chosen.length) return { chosen, matched };
  }
  return { chosen: [], matched };
}
function cmdPick() {
  const tags = String(opt("tags", "")).split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (!tags.length) die("Give the site's tags: --tags gym,fitness,dark (business type, audience, mood).");
  const n = Math.max(2, Math.min(5, parseInt(opt("n", "3"), 10) || 3));
  const seed = String(opt("seed", `${Date.now()}-${Math.random()}`));
  const useHistory = !flag("no-history");
  const { chosen, matched } = pick({ tags, n, seed, useHistory });
  if (!chosen.length) die("The style library is empty.");
  const letters = "ABCDE";
  const picked = chosen.map((c, i) => ({ letter: letters[i], id: c.s.id, name: c.s.name, overlap: c.overlap, style: c.s }));
  const sectionKeys = [...new Set(picked.flatMap((p) => Object.keys(p.style.sections || {})))];
  const order = ["hero", "proof", "about", "offer", "work", "feature", "process", "schedule", "results", "team", "pricing", "testimonials", "faq", "cta", "footer"];
  sectionKeys.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
  const ingClashes = [];
  for (const a of picked) for (const b of picked) if (a !== b) for (const c of a.style.clashes_with || []) if (Object.values(b.style.sections || {}).some((s) => (s.uses || []).includes(c))) ingClashes.push(`${a.letter} clashes with ${b.letter}'s "${c}": don't combine those two`);
  const mix = { seed, tags, created: new Date().toISOString(), styles: picked.map((p) => p.id), letters: Object.fromEntries(picked.map((p) => [p.letter, p.id])) };
  if (useHistory) {
    try { fs.mkdirSync(HOME, { recursive: true }); const h = readHistory(); h.picks = [...(h.picks || []), { at: mix.created, tags, styles: mix.styles }].slice(-50); fs.writeFileSync(HISTORY, JSON.stringify(h, null, 2)); } catch { /* history is a nice-to-have */ }
  }
  const project = opt("project");
  if (typeof project === "string") {
    const dir = path.join(project, "docs", "nomsmin");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "design-mix.json"), JSON.stringify(mix, null, 2) + "\n");
  }
  if (flag("json")) { console.log(JSON.stringify({ ...mix, picked: picked.map(({ style, ...p }) => ({ ...p, style })), matched, warnings: ingClashes }, null, 2)); return; }
  const L = [];
  L.push(`Design dice (seed ${seed}) for: ${tags.join(", ")}`);
  if (matched < n) L.push(`Note: only ${matched} style(s) in the library match these tags, so the rest were picked for variety. Consider adding styles for this kind of site.`);
  L.push("");
  for (const p of picked) {
    const s = p.style;
    L.push(`${p.letter}. ${s.name} (${s.id})${s._local ? " [your library]" : ""}: ${s.mood}`);
    L.push(`   Colour pattern: ${s.color_pattern.base} base; accent on ${s.color_pattern.accent_use.join(", ")}. Images: ${s.color_pattern.image_treatment || "any"}.`);
    L.push(`   Shape: ${s.shape}. Type: ${s.type.display}, ${s.type.headline}.`);
    L.push(`   Signature: ${s.signature.join("; ")}.`);
    L.push(`   Motion: ${s.motion.personality} (${s.motion.reveals.join(", ")}; hovers ${(s.motion.hovers || []).join(", ") || "none"}).`);
    L.push(`   Human touches: ${s.human_touches.join("; ")}. Don't: ${s.donts.join("; ")}.`);
  }
  L.push("", "Section ingredients to invent from (layout / media / type / motion / interaction):");
  for (const k of sectionKeys) {
    L.push(`  ${k}:`);
    for (const p of picked) { const v = p.style.sections?.[k]; if (v) L.push(`    ${p.letter}: ${v.layout} / ${v.media} / ${v.type} / ${v.motion} / ${v.interaction}${v.uses?.length ? `  [${v.uses.join(", ")}]` : ""}`); }
  }
  if (ingClashes.length) L.push("", "Watch out:", ...[...new Set(ingClashes)].map((c) => `  ${c}`));
  L.push("", "Next (references/design-invention.md): the user's choices and brand come first; these styles fill only what's open.");
  L.push("Write the concept, then 3 new ideas for the hero and 2 other key sections, each borrowing from at least 2 letters plus a twist from the concept. Run the 5 checks, show the 3 directions, and build the one the user picks.");
  if (typeof project === "string") L.push(`Saved the mix to ${path.join(project, "docs", "nomsmin", "design-mix.json")}.`);
  console.log(L.join("\n"));
}

// ---------- learning: what this owner (and machine) picks and likes ----------
// Kept on this computer only (~/.nomsmin/style-learning.json). Nothing is sent anywhere.
function readLearning() { try { const l = readJSON(LEARNING); return { styles: l.styles || {}, tags: l.tags || {} }; } catch { return { styles: {}, tags: {} }; } }
function writeLearning(l) { fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(LEARNING, JSON.stringify({ version: 1, ...l }, null, 2) + "\n"); }
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
function learnedBoost(l, id, tags) {
  const tagScore = clamp(tags.reduce((a, t) => a + (l.tags[t]?.[id] || 0), 0), -2, 4);
  const r = l.styles[id]?.ratings || [];
  const rating = r.length ? (r.reduce((a, b) => a + b, 0) / r.length - 3) * 0.4 : 0;
  return Math.max(0.3, 1 + 0.25 * tagScore + rating);
}
function readMix(project) {
  const f = path.join(project, "docs", "nomsmin", "design-mix.json");
  if (!fs.existsSync(f)) die(`No ${f}. Run: styles.mjs pick --tags ... --project ${project}`);
  return { f, mix: readJSON(f) };
}
function cmdChose() {
  const project = positional[0];
  const letter = String(opt("letter", "")).toUpperCase();
  if (!project || !/^[A-E]$/.test(letter)) die("Usage: styles.mjs chose <project-dir> --letter A|B|C (the direction the owner picked)");
  const { f, mix } = readMix(project);
  const id = mix.letters?.[letter];
  if (!id) die(`The mix in ${f} has no direction ${letter}.`);
  if (mix.chosen) die(`Already recorded: the owner chose ${mix.chosen.letter} (${mix.chosen.id}). Each mix counts once.`);
  const l = readLearning();
  for (const sid of mix.styles || []) {
    const st = (l.styles[sid] ||= { shown: 0, chosen: 0, ratings: [] });
    st.shown += 1;
    if (sid === id) st.chosen += 1;
    for (const t of mix.tags || []) { const m = (l.tags[t] ||= {}); m[sid] = clamp((m[sid] || 0) + (sid === id ? 1 : -0.25), -3, 6); }
  }
  writeLearning(l);
  mix.chosen = { letter, id, at: new Date().toISOString() };
  fs.writeFileSync(f, JSON.stringify(mix, null, 2) + "\n");
  console.log(`✓ Learned: for ${(mix.tags || []).join(", ")} sites, the owner chose ${letter} (${id}). Future picks on this computer lean that way. Nothing was sent anywhere.`);
}
function cmdRate() {
  const project = positional[0];
  const rating = parseInt(opt("rating", ""), 10);
  if (!project || !(rating >= 1 && rating <= 5)) die("Usage: styles.mjs rate <project-dir> --rating 1-5 (how the finished design turned out)");
  const { f, mix } = readMix(project);
  const ids = mix.chosen ? [mix.chosen.id] : mix.styles || [];
  const l = readLearning();
  for (const sid of ids) { const st = (l.styles[sid] ||= { shown: 0, chosen: 0, ratings: [] }); st.ratings = [...st.ratings, rating].slice(-20); }
  writeLearning(l);
  mix.rating = rating;
  fs.writeFileSync(f, JSON.stringify(mix, null, 2) + "\n");
  console.log(`✓ Saved ${rating}/5 for ${ids.join(", ")} on this computer. To help every Nomsmin user, share it: styles.mjs feedback ${project} --rating ${rating}`);
}
function cmdLearned() {
  const l = readLearning();
  const names = Object.fromEntries(loadStyles().map((s) => [s.id, s.name]));
  const rows = Object.entries(l.styles);
  if (!rows.length) { console.log("Nothing learned yet. After the owner picks a direction, run: styles.mjs chose <project-dir> --letter B"); return; }
  if (flag("json")) { console.log(JSON.stringify(l, null, 2)); return; }
  console.log("What Nomsmin has learned on this computer (stays here):\n");
  for (const [id, st] of rows.sort((a, b) => b[1].chosen - a[1].chosen)) {
    const avg = st.ratings.length ? (st.ratings.reduce((a, b) => a + b, 0) / st.ratings.length).toFixed(1) : "-";
    console.log(`  ${id.padEnd(12)} ${String(names[id] || "?").padEnd(18)} chosen ${st.chosen}/${st.shown}  rating ${avg}`);
  }
  const top = Object.entries(l.tags).map(([t, m]) => { const best = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; return best && best[1] > 0 ? `  ${t}: leans to ${best[0]} (${names[best[0]] || "?"})` : null; }).filter(Boolean);
  if (top.length) console.log("\nBy kind of site:\n" + top.join("\n"));
  console.log(`\nReset with: rm ${LEARNING}`);
}

// ---------- coverage: which kinds of site the library is thin on ----------
const KINDS = ["restaurant", "cafe", "ecommerce", "fashion", "furniture", "beauty", "salon", "spa", "clinic", "medical", "dentist", "therapy", "gym", "fitness", "coaching", "education", "courses", "saas", "software", "ai", "agency", "portfolio", "photography", "architecture", "construction", "home-services", "real-estate", "legal", "finance", "consulting", "hotel", "travel", "event", "conference", "wedding", "music", "magazine", "blog", "podcast", "nonprofit", "kids", "community", "app"];
function cmdCoverage() {
  const active = loadStyles({ local: false }).filter((s) => s.status === "active");
  const rows = KINDS.map((k) => ({ k, n: active.filter((s) => (s.tags || []).some((t) => t === k || t.startsWith(k + "-") || t.endsWith("-" + k))).length }));
  if (flag("json")) { console.log(JSON.stringify(rows)); return; }
  for (const r of rows) console.log(`${r.k.padEnd(14)} ${"#".repeat(r.n).padEnd(8)} ${r.n}${r.n < 2 ? "  <- thin: study a site of this kind next" : ""}`);
  console.log(`\n${active.length} active styles. Thin kinds are the best next studies (see "Teaching Nomsmin a new style" in references/design-invention.md).`);
}

// ---------- new: start a style from a site you studied ----------
function cmdNew() {
  const url = positional[0];
  const name = opt("name");
  const tags = String(opt("tags", "")).split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (!/^https?:\/\//.test(url || "") || typeof name !== "string" || tags.length < 6) die('Usage: styles.mjs new <url-you-studied> --name "Style Name" --tags a,b,c,d,e,f [--out dir]');
  const out = typeof opt("out") === "string" ? opt("out") : LIB;
  const used = [...styleFiles(LIB), ...styleFiles(out)].map((f) => parseInt((path.basename(f).match(/style-(\d+)/) || [])[1] || "0", 10));
  const id = `style-${String(Math.max(0, ...used) + 1).padStart(3, "0")}`;
  const todo = "TODO";
  const sec = { layout: todo, media: todo, type: todo, motion: todo, interaction: todo, uses: [] };
  const draft = { status: "active", id, name, tags, mood: todo, sources: [{ url, note: `Studied ${new Date().toISOString().slice(0, 7)}: ${todo}` }],
    color_pattern: { base: todo, contrast: todo, accent_use: [], moments: [], image_treatment: todo }, shape: todo,
    type: { display: todo, case: todo, headline: todo, labels: todo, numbers: todo },
    sections: { hero: sec, about: sec, offer: sec, cta: sec }, signature: [], motion: { personality: todo, reveals: [], hovers: [] },
    human_touches: [], donts: [], clashes_with: [], score: { ratings: 0, average: null } };
  fs.mkdirSync(out, { recursive: true });
  const dest = path.join(out, `${id}.json`);
  fs.writeFileSync(dest, JSON.stringify(draft, null, 2) + "\n");
  console.log(`✓ Drafted ${dest}. Fill every TODO from what you saw (patterns, never colour codes or copied text), then run: styles.mjs validate`);
}


// ---------- gallery: one static page showing every style (docs/styles/index.html) ----------
function cmdGallery() {
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const list = loadStyles({ local: false }).filter((s) => s.status === "active");
  const kindsOf = (s) => KINDS.filter((k) => (s.tags || []).some((t) => t === k || t.startsWith(k + "-") || t.endsWith("-" + k)));
  const usedKinds = KINDS.filter((k) => list.some((s) => kindsOf(s).includes(k)));
  const radius = { sharp: "0px", rounded: "10px", soft: "22px" };
  const card = (s) => {
    const host = (() => { try { return new URL(s.sources[0].url).hostname; } catch { return ""; } })();
    const d = s.type?.display || "tight-grotesk";
    const words = String(s.name).split(" ");
    const title = d === "grotesk-plus-serif" && words.length > 1 ? `${esc(words[0])} <em>${esc(words.slice(1).join(" "))}</em>` : esc(s.name);
    return `<article class="card" data-kinds="${esc(kindsOf(s).join(" "))}">
  <div class="pv base-${esc(s.color_pattern.base)} d-${esc(d)}" style="--r:${radius[s.shape] || "10px"}">
    <div class="pv-nav"><i></i><span></span><span></span><span></span><b></b></div>
    <div class="pv-title">${title}</div>
    <div class="pv-row"><b></b><span></span></div>
    <div class="pv-blocks"><div></div><div></div><div></div></div>
  </div>
  <div class="meta">
    <div class="id">${esc(s.id)} · ${esc(s.color_pattern.base)} · ${esc(s.shape)} · ${esc(d.replace(/-/g, " "))}</div>
    <h3>${esc(s.name)}</h3>
    <p>${esc(s.mood)}</p>
    <ul>${(s.signature || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
    <div class="tags">${(s.tags || []).slice(0, 8).map((t) => `<span>${esc(t)}</span>`).join("")}</div>
    ${host ? `<div class="src">Learned from <a href="${esc(s.sources[0].url)}" rel="noopener nofollow" target="_blank">${esc(host)}</a></div>` : ""}
  </div>
</article>`;
  };
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nomsmin styles: ${list.length} design starting points</title>
<meta name="description" content="Every design style Nomsmin can mix when it designs a site: ${list.length} styles learned from top templates, described as patterns so your own brand colours are always used.">
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..600&family=Inter+Tight:wght@400;500;700;800&family=Martian+Mono:wght@400&display=swap">
<style>
:root{--ink:#0b0b0d;--body:#47474e;--muted:#8d8d95;--line:#e6e6e8;--tint:#f5f5f3;--blue:#0000fd;--serif:"Fraunces",Georgia,serif;--sans:"Inter Tight",system-ui,sans-serif;--mono:"Martian Mono",ui-monospace,monospace}
*{box-sizing:border-box}body{margin:0;background:#fff;color:var(--ink);font:16px/1.5 var(--sans)}
a{color:inherit}header,main,footer{max-width:1312px;margin:0 auto;padding:0 24px}
header{padding-top:40px}.back{font:12px var(--mono);text-transform:uppercase;letter-spacing:.06em;color:var(--muted);text-decoration:none}
h1{font:400 clamp(40px,6vw,76px)/1.02 var(--serif);letter-spacing:-.02em;margin:24px 0 12px;max-width:16ch}
.lede{color:var(--body);max-width:62ch;margin:0 0 28px}
.filters{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 28px}
.filters button{font:12px var(--mono);border:1px solid var(--line);background:#fff;padding:7px 12px;border-radius:999px;cursor:pointer;color:var(--ink)}
.filters button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:24px;padding-bottom:64px}
.card{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#fff;display:flex;flex-direction:column}
.card[hidden]{display:none}
.pv{aspect-ratio:16/10;padding:16px;display:flex;flex-direction:column;gap:10px;overflow:hidden}
.base-light{background:#fff;color:var(--ink);border-bottom:1px solid var(--line)}.base-dark{background:#111114;color:#f4f4f0}.base-grey{background:#e9e9e6;color:var(--ink)}
.pv-nav{display:flex;align-items:center;gap:8px}.pv-nav i{width:18px;height:18px;border-radius:var(--r);background:currentColor;opacity:.85}
.pv-nav span{height:4px;width:22px;background:currentColor;opacity:.3;border-radius:2px}.pv-nav b{margin-left:auto;height:14px;width:48px;border-radius:var(--r);background:var(--blue)}
.pv-title{font:500 30px/1 var(--sans);letter-spacing:-.03em;margin-top:auto}
.d-display-sans .pv-title{font-weight:800}.d-condensed-caps .pv-title{font-weight:800;text-transform:uppercase;transform:scaleX(.78);transform-origin:left;letter-spacing:-.01em;white-space:nowrap}
.d-serif-editorial .pv-title{font:300 32px/1 var(--serif);letter-spacing:-.02em}.d-grotesk-plus-serif .pv-title em{font:italic 400 32px/1 var(--serif);color:var(--blue)}
.d-mono .pv-title{font:400 22px/1.1 var(--mono)}
.pv-row{display:flex;gap:8px;align-items:center}.pv-row b{height:16px;width:64px;border-radius:var(--r);background:var(--blue)}.pv-row span{height:16px;width:56px;border-radius:var(--r);border:1px solid currentColor;opacity:.4}
.pv-blocks{display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px;height:42px}.pv-blocks div{border-radius:var(--r);background:currentColor;opacity:.12}
.meta{padding:18px 18px 20px;display:flex;flex-direction:column;gap:8px;flex:1}
.id{font:11px var(--mono);color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
h3{font:400 24px/1.1 var(--serif);margin:0}.meta p{margin:0;color:var(--body);font-size:14px}
.meta ul{margin:0;padding-left:18px;color:var(--body);font-size:13px}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}.tags span{font:11px var(--mono);background:var(--tint);padding:3px 8px;border-radius:999px;color:var(--body)}
.src{font-size:12px;color:var(--muted)}
footer{border-top:1px solid var(--line);padding:28px 24px 48px;color:var(--muted);font-size:14px}
@media (prefers-reduced-motion:no-preference){.card{transition:transform .2s}.card:hover{transform:translateY(-3px)}}
</style>
</head>
<body>
<header>
  <a class="back" href="../">← Nomsmin</a>
  <h1>${list.length} styles your site can be built from</h1>
  <p class="lede">When Nomsmin designs a site it rolls the design dice: it picks three styles that fit the kind of site, mixes their ideas with a concept for your business, and shows you three directions. Each style was learned from a top template by studying its patterns, never copying it, and uses your own brand colours. The blue in these previews stands for your colour. It also learns from what you pick on your own computer.</p>
  <div class="filters" role="group" aria-label="Filter by kind of site">
    <button type="button" aria-pressed="true" data-k="">All</button>
    ${usedKinds.map((k) => `<button type="button" aria-pressed="false" data-k="${esc(k)}">${esc(k.replace(/-/g, " "))}</button>`).join("\n    ")}
  </div>
</header>
<main class="grid">
${list.map(card).join("\n")}
</main>
<footer>Generated by <code>styles.mjs gallery</code>. Want a style for a kind of site that's missing? <a href="https://github.com/nomsmin/nomsmin/blob/main/CONTRIBUTING.md">Add one</a> or <a href="https://github.com/nomsmin/nomsmin/issues/new?labels=style-request&amp;title=Style+request%3A+">ask for one</a>.</footer>
<script>
document.querySelectorAll(".filters button").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll(".filters button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  const k = b.dataset.k;
  document.querySelectorAll(".card").forEach((c) => { c.hidden = Boolean(k) && !c.dataset.kinds.split(" ").includes(k); });
}));
</script>
</body>
</html>
`;
  const out = typeof opt("out") === "string" ? opt("out") : null;
  if (!out) { process.stdout.write(html); return; }
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, html);
  console.log(`✓ Wrote ${out} (${list.length} styles, ${usedKinds.length} kinds of site).`);
}

// ---------- save an approved design to the user's own library ----------
function cmdSave() {
  const project = positional[0];
  if (!project) die("Usage: styles.mjs save <project-dir> (reads docs/nomsmin/style.json)");
  const f = path.join(project, "docs", "nomsmin", "style.json");
  if (!fs.existsSync(f)) die(`No ${f}. Write the approved design there in the style format first (see references/design-invention.md).`);
  const s = readJSON(f);
  if (!/^local-/.test(s.id || "")) s.id = "local-" + String(s.name || "design").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const errs = validateStyle(s, null, new Set(ingredients().map((i) => i.id)));
  if (errs.length) die(`style.json has problems:\n${errs.join("\n")}`);
  fs.mkdirSync(LOCAL, { recursive: true });
  const dest = path.join(LOCAL, `${s.id}.json`);
  fs.writeFileSync(dest, JSON.stringify(s, null, 2) + "\n");
  console.log(`✓ Saved ${s.name} as ${s.id} in your own library (${dest}). Future picks on this machine can use it. It is not shared with anyone.`);
}

// ---------- feedback: builds a pre-filled GitHub issue link; sends nothing ----------
function cmdFeedback() {
  const project = positional[0];
  const rating = parseInt(opt("rating", ""), 10);
  if (!project || !(rating >= 1 && rating <= 5)) die("Usage: styles.mjs feedback <project-dir> --rating 1-5 [--comment \"...\"]");
  const mixFile = path.join(project, "docs", "nomsmin", "design-mix.json");
  const mix = fs.existsSync(mixFile) ? readJSON(mixFile) : { styles: [], tags: [] };
  let version = "?";
  try { version = (fs.readFileSync(path.join(here, "..", "SKILL.md"), "utf8").match(/version:\s*"?([\w.-]+)/) || [])[1] || "?"; } catch { /* ignore */ }
  // Strip anything personal: emails, links, phone-like numbers. Keep it short.
  const comment = String(opt("comment", "") === true ? "" : opt("comment", ""))
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email removed]").replace(/https?:\/\/\S+/g, "[link removed]").replace(/\+?\d[\d\s-]{7,}\d/g, "[number removed]").slice(0, 500);
  const payload = { rating, styles: mix.styles || [], tags: mix.tags || [], seed: mix.seed || null, nomsmin_version: version, comment };
  const title = `Style feedback: ${rating}/5 for ${payload.styles.join(" + ") || "a design"}`;
  const body = [
    `**Rating:** ${rating}/5`, `**Styles mixed:** ${payload.styles.join(", ") || "unknown"}`, `**Site tags:** ${payload.tags.join(", ") || "none"}`,
    `**Seed:** ${payload.seed || "none"}`, `**Nomsmin version:** ${version}`, "", "**What worked or didn't:**", comment || "(no comment)", "",
    "_Sent with the site owner's OK. Contains no site name, code or personal details._",
  ].join("\n");
  const url = `${REPO_ISSUES}?labels=style-feedback&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  if (flag("json")) { console.log(JSON.stringify({ payload, title, url }, null, 2)); return; }
  console.log(["This is exactly what would be shared (nothing is sent by this command):", "", body, "", "To send it, open this link and press Submit (needs a free GitHub account):", url].join("\n"));
}

// ---------- list / show / ingredients ----------
function cmdList() {
  const tag = opt("tag");
  const list = loadStyles().filter((s) => typeof tag !== "string" || (s.tags || []).includes(tag));
  for (const s of list) console.log(`${s.id.padEnd(14)} ${String(s.name).padEnd(20)} ${s.status === "retired" ? "(retired) " : ""}${s.score?.average ? `★${s.score.average} (${s.score.ratings}) ` : ""}${(s.tags || []).join(", ")}`);
  console.log(`\n${list.length} style(s).`);
}
function cmdShow() {
  const id = positional[0];
  const s = loadStyles().find((x) => x.id === id);
  if (!s) die(`No style ${id}. Run: styles.mjs list`);
  const { _file, _local, ...clean } = s;
  console.log(JSON.stringify(clean, null, 2));
}
function cmdIngredients() {
  const kind = opt("kind");
  const id = cmd === "ingredient" ? positional[0] : null;
  const list = ingredients().filter((i) => (!id || i.id === id) && (typeof kind !== "string" || i.kind === kind));
  if (id && !list.length) die(`No ingredient ${id}.`);
  for (const i of list) console.log(id ? `${i.name} (${i.id}, ${i.kind})\n  Build: ${i.build}\n  Phone: ${i.phone}\n  Speed: ${i.speed}\n  Reduced motion: ${i.reduced_motion}` : `${i.id.padEnd(24)} ${i.kind.padEnd(12)} ${i.name}`);
}

const HELP = `Nomsmin style library
  list [--tag gym]            List styles (library + your saved ones)
  show <id>                   Print one style
  ingredients [--kind k]      List ingredients; ingredient <id> for its recipe
  validate [files...]         Check the library (or given files)
  pick --tags a,b,c [--n 3] [--seed s] [--project dir] [--json] [--no-history]
                              Roll the design dice: pick styles to invent from
  save <project-dir>          Keep an approved design (docs/nomsmin/style.json) in your own library
  chose <project-dir> --letter B
                              Learn from the direction the owner picked (stays on this computer)
  rate <project-dir> --rating 1-5
                              Learn how the finished design turned out (stays on this computer)
  learned [--json]            Show what has been learned and how it changes picks
  coverage [--json]           Which kinds of site the library is thin on
  gallery [--out file]        One page showing every style (docs/styles/index.html)
  new <url> --name "Name" --tags a,b,c,d,e,f [--out dir]
                              Start a new style file from a site you studied
  feedback <project-dir> --rating 1-5 [--comment "..."]
                              Show the feedback and a pre-filled GitHub issue link (sends nothing)`;
const run = { list: cmdList, show: cmdShow, ingredients: cmdIngredients, ingredient: cmdIngredients, validate: cmdValidate, pick: cmdPick, save: cmdSave, feedback: cmdFeedback, chose: cmdChose, rate: cmdRate, learned: cmdLearned, coverage: cmdCoverage, new: cmdNew, gallery: cmdGallery }[cmd];
if (!run) { console.log(HELP); process.exit(cmd && !["help", "--help", "-h"].includes(cmd) ? 1 : 0); }
run();
