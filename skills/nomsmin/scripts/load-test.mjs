#!/usr/bin/env node
// Nomsmin load test. Node 18+, no dependencies.
//
//   node load-test.mjs <url> [--users 25] [--duration 30] [--method GET] [--header "Name: value"]
//                            [--body '<json>'] [--timeout 10000] [--out <file>] [--i-own-this]
//
// Sends <users> visitors at once, each requesting <url> again as soon as the last answer arrives,
// for <duration> seconds. Prints p50/p95/p99 response times, requests per second and the error rate,
// and checks them against the budgets in references/performance.md (p95 300 ms, under 1% errors).
// Save with --out and record it: blueprint.mjs ingest-perf <project> <file>.
//
// Only test a site you own or run, and point it at staging, not production. Anything that isn't
// localhost needs --i-own-this. Users are capped at 200 and duration at 300 s: this checks that your
// own site holds up, it isn't a stress tool.

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : def; };
const flag = (name) => args.includes(`--${name}`);
const allOpts = (name) => args.flatMap((a, i) => (a === `--${name}` && args[i + 1] !== undefined ? [args[i + 1]] : []));

if (flag("help") || flag("h") || !args.length) {
  console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 16).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(args.length ? 0 : 1);
}

const valueOpts = new Set(["users", "duration", "method", "header", "body", "timeout", "out"]);
const url = args.find((a, i) => !a.startsWith("--") && !(i > 0 && valueOpts.has(args[i - 1].replace(/^--/, ""))));
let target;
try { target = new URL(url); } catch { console.error(`Not a valid URL: ${url}`); process.exit(1); }
if (!["http:", "https:"].includes(target.protocol)) { console.error("Only http and https URLs."); process.exit(1); }

const local = /^(localhost|127\.0\.0\.1|\[?::1\]?|0\.0\.0\.0|[\w-]+\.local|host\.docker\.internal)$/i.test(target.hostname);
if (!local && !flag("i-own-this")) {
  console.error(`${target.hostname} is not local. Only load-test a site you own or run (ideally staging), then add --i-own-this.`);
  process.exit(1);
}

const users = Math.min(200, Math.max(1, parseInt(opt("users", "25"), 10) || 25));
const duration = Math.min(300, Math.max(1, parseInt(opt("duration", "30"), 10) || 30));
const timeout = Math.max(100, parseInt(opt("timeout", "10000"), 10) || 10000);
const method = String(opt("method", "GET")).toUpperCase();
const body = opt("body");
const headers = { "user-agent": "nomsmin-load-test" };
for (const h of allOpts("header")) { const i = h.indexOf(":"); if (i > 0) headers[h.slice(0, i).trim()] = h.slice(i + 1).trim(); }
if (body && !Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) headers["content-type"] = "application/json";

const times = [];
let errors = 0, requests = 0;
const statuses = {};
const end = Date.now() + duration * 1000;

async function visitor() {
  while (Date.now() < end) {
    const t0 = performance.now();
    try {
      const res = await fetch(target, { method, headers, body: body && method !== "GET" ? body : undefined, signal: AbortSignal.timeout(timeout), redirect: "manual" });
      await res.arrayBuffer();
      statuses[res.status] = (statuses[res.status] || 0) + 1;
      if (res.status >= 500 || res.status === 429) errors++;
    } catch (e) {
      errors++;
      const k = e && e.name === "TimeoutError" ? "timeout" : "network";
      statuses[k] = (statuses[k] || 0) + 1;
    }
    times.push(performance.now() - t0);
    requests++;
  }
}

console.log(`Load test: ${users} users at once → ${method} ${target.href} for ${duration} s…`);
const started = Date.now();
await Promise.all(Array.from({ length: users }, visitor));
const secs = (Date.now() - started) / 1000;

times.sort((a, b) => a - b);
const pct = (p) => (times.length ? Math.round(times[Math.min(times.length - 1, Math.floor((p / 100) * times.length))]) : null);
const result = {
  tool: "nomsmin-load-test",
  url: target.href,
  method,
  concurrency: users,
  duration_s: Math.round(secs),
  requests,
  rps: Math.round((requests / secs) * 10) / 10,
  p50_ms: pct(50),
  p95_ms: pct(95),
  p99_ms: pct(99),
  error_rate: requests ? Math.round((errors / requests) * 10000) / 10000 : 1,
  statuses,
  ran_at: new Date().toISOString(),
};

const ok95 = result.p95_ms !== null && result.p95_ms <= 300, okErr = result.error_rate <= 0.01;
console.log(`  ${requests} requests, ${result.rps} per second`);
console.log(`  p50 ${result.p50_ms} ms · p95 ${result.p95_ms} ms · p99 ${result.p99_ms} ms`);
console.log(`  ${ok95 ? "✓" : "✗"} p95 ${ok95 ? "within" : "over"} the 300 ms budget`);
console.log(`  ${okErr ? "✓" : "✗"} errors ${Math.round(result.error_rate * 1000) / 10}% (budget under 1%) · statuses ${JSON.stringify(statuses)}`);
if (!ok95 || !okErr) console.log("  Slow or failing under load usually means: no connection pooling, missing indexes, N+1 queries, or slow work inside the request (see performance.md).");

const out = opt("out");
if (out) {
  const file = path.resolve(out);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(result, null, 2) + "\n");
  console.log(`Wrote ${file}. Record it with: blueprint.mjs ingest-perf <project> ${out}`);
}
process.exit(ok95 && okErr ? 0 : 2);
