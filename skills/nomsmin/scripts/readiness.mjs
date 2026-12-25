// Nomsmin readiness: the six launch checkboxes beyond security. Node 18+, no dependencies.
// Shared by scan-project.mjs (static findings) and blueprint.mjs (readiness, ingest-perf, gate, roadmap).
//
// Areas: scalability, standards, speed, clean-code, testing, server-db.
// Each area starts at 100 and loses points for open findings (high 25, medium 10, low 4).
// Light: green at 85+ with no open high finding, red below 60, amber in between.

import fs from "node:fs";
import path from "node:path";

export const AREAS = [
  { id: "scalability", label: "Grows with traffic", plain: "Holds up when many people use it at once." },
  { id: "standards", label: "Industry standard", plain: "Set up the way professional teams ship: CI, health check, monitoring, safe config." },
  { id: "speed", label: "Fast and smooth", plain: "Pages load quickly and react instantly, even on a cheap phone." },
  { id: "clean-code", label: "Clean code", plain: "Easy for the next person (or agent) to change without breaking things." },
  { id: "testing", label: "Tested, few bugs", plain: "Automatic tests prove the main features work." },
  { id: "server-db", label: "Server and database", plain: "Connections are pooled, time-limited and recover from hiccups." },
];
const AREA_IDS = new Set(AREAS.map((a) => a.id));
const COST = { high: 25, medium: 10, low: 4 };

// Performance budgets (references/performance.md, "Budgets"). Lab numbers from Lighthouse mobile.
// INP needs real users, so the lab check uses Total Blocking Time as its stand-in.
export const BUDGETS = {
  lcp_ms: { max: 2500, label: "Largest Contentful Paint", unit: "ms" },
  cls: { max: 0.1, label: "Cumulative Layout Shift", unit: "" },
  tbt_ms: { max: 200, label: "Total Blocking Time (lab stand-in for INP)", unit: "ms" },
  js_kb: { max: 170, label: "JavaScript on first load (compressed)", unit: "KB" },
  p95_ms: { max: 300, label: "Server response p95 under load", unit: "ms" },
  error_rate: { max: 0.01, label: "Errors under load", unit: "" },
};

const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };

export function scoreReadiness(findings) {
  const open = findings.filter((f) => !f.waived);
  const areas = AREAS.map((a) => {
    const mine = open.filter((f) => f.area === a.id);
    const score = Math.max(0, 100 - mine.reduce((s, f) => s + (COST[f.severity] || 0), 0));
    const hasHigh = mine.some((f) => f.severity === "high");
    const light = score >= 85 && !hasHigh ? "green" : score < 60 ? "red" : "amber";
    return { id: a.id, label: a.label, plain: a.plain, score, light, open: mine.length };
  });
  const score = Math.round(areas.reduce((s, a) => s + a.score, 0) / areas.length);
  const light = areas.some((a) => a.light === "red") ? "red" : areas.every((a) => a.light === "green") ? "green" : "amber";
  return { score, light, areas };
}

// ---------- performance evidence (Lighthouse JSON or load-test JSON) ----------
export function parseLighthouse(lhr) {
  const a = lhr.audits || {};
  const num = (id) => (a[id] && typeof a[id].numericValue === "number" ? a[id].numericValue : null);
  const scripts = ((a["resource-summary"] || {}).details || {}).items || [];
  const script = scripts.find((i) => i.resourceType === "script");
  return {
    url: lhr.finalDisplayedUrl || lhr.finalUrl || lhr.requestedUrl || "",
    metrics: {
      lcp_ms: num("largest-contentful-paint") === null ? null : Math.round(num("largest-contentful-paint")),
      cls: num("cumulative-layout-shift") === null ? null : Math.round(num("cumulative-layout-shift") * 1000) / 1000,
      tbt_ms: num("total-blocking-time") === null ? null : Math.round(num("total-blocking-time")),
      js_kb: script && typeof script.transferSize === "number" ? Math.round(script.transferSize / 1024) : null,
      score: lhr.categories && lhr.categories.performance && typeof lhr.categories.performance.score === "number" ? Math.round(lhr.categories.performance.score * 100) : null,
    },
    form_factor: (lhr.configSettings && lhr.configSettings.formFactor) || "",
  };
}

export function ingestPerf(docsDir, reportFile, { page = "" } = {}) {
  const raw = readJson(reportFile);
  if (!raw) throw new Error(`Could not read JSON at ${reportFile}`);
  const outPath = path.join(docsDir, "perf-results.json");
  const cur = readJson(outPath) || {};
  const out = { pages: Array.isArray(cur.pages) ? cur.pages : [], load: Array.isArray(cur.load) ? cur.load : [], waivers: Array.isArray(cur.waivers) ? cur.waivers : [] };
  const ran_at = new Date().toISOString();
  let kind, entry;
  if (raw.tool === "nomsmin-load-test") {
    kind = "load";
    entry = { url: raw.url, concurrency: raw.concurrency, duration_s: raw.duration_s, requests: raw.requests, rps: raw.rps, p50_ms: raw.p50_ms, p95_ms: raw.p95_ms, p99_ms: raw.p99_ms, error_rate: raw.error_rate, ran_at };
    out.load = out.load.filter((l) => l.url !== entry.url);
    out.load.push(entry);
  } else if (raw.audits && (raw.finalUrl || raw.finalDisplayedUrl || raw.requestedUrl)) {
    kind = "lighthouse";
    const p = parseLighthouse(raw);
    entry = { page: page || p.url, url: p.url, form_factor: p.form_factor, metrics: p.metrics, ran_at };
    out.pages = out.pages.filter((x) => x.page !== entry.page);
    out.pages.push(entry);
  } else {
    throw new Error("Unsupported report. Give a Lighthouse JSON (`lighthouse <url> --output=json`) or a load-test JSON (`load-test.mjs --out`).");
  }
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  return { outPath, kind, entry };
}

const waived = (perf, metric, page) => (perf.waivers || []).find((w) => w && w.metric === metric && (!w.page || w.page === page) && w.reason);

// Budget misses as readiness findings (and gate failures when not waived).
export function perfFindings(perf) {
  const out = [];
  if (!perf) return out;
  for (const p of perf.pages || []) {
    for (const key of ["lcp_ms", "cls", "tbt_ms", "js_kb"]) {
      const v = p.metrics && p.metrics[key];
      if (v === null || v === undefined || v <= BUDGETS[key].max) continue;
      const w = waived(perf, key, p.page);
      out.push({ area: "speed", severity: key === "lcp_ms" || key === "tbt_ms" ? "medium" : "low", id: `budget.${key}`, message: `${p.page}: ${BUDGETS[key].label} is ${v}${BUDGETS[key].unit}, budget ${BUDGETS[key].max}${BUDGETS[key].unit}.`, files: [], waived: Boolean(w), waiver: w ? w.reason : undefined });
    }
  }
  for (const l of perf.load || []) {
    for (const key of ["p95_ms", "error_rate"]) {
      const v = l[key];
      if (v === null || v === undefined || v <= BUDGETS[key].max) continue;
      const w = waived(perf, key, l.url);
      out.push({ area: "scalability", severity: "high", id: `budget.${key}`, message: `${l.url} at ${l.concurrency} users at once: ${BUDGETS[key].label} is ${key === "error_rate" ? Math.round(v * 1000) / 10 + "%" : v + "ms"}, budget ${key === "error_rate" ? "1%" : BUDGETS[key].max + "ms"}.`, files: [], waived: Boolean(w), waiver: w ? w.reason : undefined });
    }
  }
  return out;
}

export function testFindings(tests) {
  if (!tests || !Array.isArray(tests.checks)) return [{ area: "testing", severity: "medium", id: "no-feature-results", message: "No feature test results recorded yet. Run `blueprint.mjs scaffold-tests --kind features`, make the tests real, then `ingest-results --kind features`.", files: [] }];
  const failing = tests.checks.filter((c) => c.status === "fail");
  const todo = tests.checks.filter((c) => c.status === "todo");
  const out = [];
  if (failing.length) out.push({ area: "testing", severity: "high", id: "feature-tests-failing", message: `${failing.length} feature test(s) fail: ${failing.slice(0, 5).map((c) => c.id).join(", ")}${failing.length > 5 ? "…" : ""}.`, files: [] });
  if (todo.length) out.push({ area: "testing", severity: "low", id: "feature-tests-todo", message: `${todo.length} feature test(s) are still placeholders.`, files: [] });
  if (!tests.checks.some((c) => String(c.id).startsWith("feature.integration.") && c.status === "pass")) out.push({ area: "testing", severity: "medium", id: "no-integration-results", message: "No passing integration tests against a real test database. Run `blueprint.mjs scaffold-tests --kind integration`, point TEST_DATABASE_URL at a throwaway Postgres, then `ingest-results --kind features`.", files: [] });
  return out;
}

function hasTables(docsDir) {
  const bp = readJson(path.join(docsDir, "blueprint.json"));
  return Boolean(bp && Array.isArray(bp.nodes) && bp.nodes.some((n) => n && n.type === "table"));
}

// Gate failures from speed, load and feature tests. With `launch`, the evidence must exist.
export function readinessGateFailures(docsDir, { launch = false } = {}) {
  const failures = [];
  const perf = readJson(path.join(docsDir, "perf-results.json"));
  const tests = readJson(path.join(docsDir, "test-results.json"));
  for (const f of perfFindings(perf)) if (!f.waived) failures.push(`performance budget missed: ${f.message} (fix it, or record a waiver with the owner's reason in perf-results.json)`);
  if (tests && Array.isArray(tests.checks)) {
    const failing = tests.checks.filter((c) => c.status === "fail");
    if (failing.length) failures.push(`${failing.length} feature test(s) failing`);
  }
  if (launch) {
    if (!perf || !(perf.pages || []).length) failures.push("no Lighthouse results (run Lighthouse on the key pages, then `blueprint.mjs ingest-perf`)");
    if (!perf || !(perf.load || []).length) failures.push("no load test result (run `scripts/load-test.mjs` against staging, then `ingest-perf`)");
    if (!tests || !Array.isArray(tests.checks) || !tests.checks.length) failures.push("no feature test results (run `ingest-results --kind features`)");
    else if (hasTables(docsDir) && !tests.checks.some((c) => String(c.id).startsWith("feature.integration.") && c.status === "pass")) failures.push("no passing integration tests against a real test database (run `scaffold-tests --kind integration`, then `ingest-results --kind features`)");
  }
  return failures;
}

// Merge static scan findings with runtime evidence into one readiness report.
export function buildReadiness(scan, docsDir) {
  const findings = [];
  for (const f of (scan && scan.readiness && scan.readiness.findings) || []) if (AREA_IDS.has(f.area)) findings.push(f);
  const perf = readJson(path.join(docsDir, "perf-results.json"));
  const tests = readJson(path.join(docsDir, "test-results.json"));
  findings.push(...perfFindings(perf), ...testFindings(tests));
  if (!perf || !(perf.pages || []).length) findings.push({ area: "speed", severity: "low", id: "no-speed-results", message: "No Lighthouse results yet (Phase 8 measures them).", files: [] });
  if (!perf || !(perf.load || []).length) findings.push({ area: "scalability", severity: "low", id: "no-load-test", message: "No load test yet (Phase 8 runs `scripts/load-test.mjs` against staging).", files: [] });
  const summary = scoreReadiness(findings);
  const noCode = Boolean(scan) && scan.mode === "new";
  return { generated_at: new Date().toISOString(), ...summary, no_code: noCode, findings, evidence: { perf: Boolean(perf), tests: Boolean(tests) } };
}

export function readinessMarkdown(r, site = "") {
  const dot = { green: "🟢", amber: "🟠", red: "🔴" };
  const L = [`# Launch readiness${site ? `: ${site}` : ""}`, "", `**${r.score}/100 ${dot[r.light]}** across six checks (security has its own score in security-report.md).`, ""];
  if (r.no_code) L.push("> No app code found yet, so only recorded results count. Run this again once Phase 1 is built.", "");
  L.push("| Check | Score | Light | Open |", "| --- | --- | --- | --- |");
  for (const a of r.areas) L.push(`| ${a.label} | ${a.score} | ${dot[a.light]} | ${a.open} |`);
  for (const a of r.areas) {
    const mine = r.findings.filter((f) => f.area === a.id);
    if (!mine.length) continue;
    L.push("", `## ${a.label}`, `_${a.plain}_`, "");
    for (const f of mine) L.push(`- **${f.severity}**${f.waived ? " (waived)" : ""} ${f.message}${f.files && f.files.length ? ` (${f.files.slice(0, 5).join(", ")}${f.count > 5 ? ", …" : ""})` : ""}`);
  }
  L.push("", "_The score comes from Nomsmin's automated checks and the results you recorded, not an independent audit._");
  return L.join("\n") + "\n";
}
