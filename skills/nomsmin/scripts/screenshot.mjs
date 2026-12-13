#!/usr/bin/env node
// Nomsmin screenshot loop: full-page screenshots of a running site at desktop and phone width,
// in light and dark, after scrolling through it, plus console errors and sideways overflow.
// Node 18+, zero dependencies. Uses an installed Chrome, Edge or Chromium (or CHROME_PATH).
//
//   node screenshot.mjs <url> [--out docs/nomsmin/screens] [--views desktop-light,desktop-dark,phone-light,phone-dark]
//                             [--reduced-motion] [--wait 1200] [--chrome <path>]
//
// Node 22+ (built-in WebSocket): full-page shots through the Chrome DevTools Protocol.
// Older Node: first-screen shots through Chrome's --screenshot flag, with a note.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith("--") && !isValueOf(a));
function isValueOf(a) { const i = args.indexOf(a); return i > 0 && ["--out", "--views", "--wait", "--chrome"].includes(args[i - 1]); }
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes(`--${n}`);

if (!url || flag("help") || flag("h")) {
  console.log("Usage: node screenshot.mjs <url> [--out docs/nomsmin/screens] [--views desktop-light,desktop-dark,phone-light,phone-dark] [--reduced-motion] [--wait 1200] [--chrome <path>]");
  process.exit(flag("help") || flag("h") ? 0 : 1);
}

const OUT = path.resolve(opt("out", path.join("docs", "nomsmin", "screens")));
const WAIT = Number(opt("wait", 1200)) || 1200;
const REDUCED = flag("reduced-motion");
const VIEW_DEFS = {
  "desktop-light": { width: 1440, height: 900, mobile: false, scheme: "light" },
  "desktop-dark": { width: 1440, height: 900, mobile: false, scheme: "dark" },
  "phone-light": { width: 390, height: 844, mobile: true, scheme: "light" },
  "phone-dark": { width: 390, height: 844, mobile: true, scheme: "dark" },
};
const VIEWS = opt("views", Object.keys(VIEW_DEFS).join(",")).split(",").map((v) => v.trim()).filter((v) => VIEW_DEFS[v]);

function findChrome() {
  const given = opt("chrome") || process.env.CHROME_PATH;
  if (given) return given;
  const env = process.env;
  const candidates = process.platform === "win32"
    ? [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA].filter(Boolean).flatMap((base) => [
        path.join(base, "Google", "Chrome", "Application", "chrome.exe"),
        path.join(base, "Microsoft", "Edge", "Application", "msedge.exe"),
        path.join(base, "Chromium", "Application", "chrome.exe"),
      ])
    : process.platform === "darwin"
      ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "/Applications/Chromium.app/Contents/MacOS/Chromium"]
      : ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"].map((b) => {
          const r = spawnSync("which", [b], { encoding: "utf8" });
          return r.status === 0 ? r.stdout.trim() : null;
        }).filter(Boolean);
  return candidates.find((p) => { try { fs.accessSync(p); return true; } catch { return false; } });
}

const chrome = findChrome();
if (!chrome) {
  console.error("No Chrome, Edge or Chromium found. Install one, or pass --chrome <path> (or set CHROME_PATH).");
  process.exit(1);
}
fs.mkdirSync(OUT, { recursive: true });
// Chrome refuses to run as root on Linux (containers, CI) unless its sandbox is off.
const BASE_FLAGS = ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check",
  ...(process.platform === "linux" && process.getuid && process.getuid() === 0 ? ["--no-sandbox"] : [])];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- fallback: Chrome's own --screenshot flag (first screen only) ----------
function fallbackShots(reason) {
  const saved = [];
  for (const name of VIEWS) {
    const v = VIEW_DEFS[name];
    const file = path.join(OUT, `${name}.png`);
    const r = spawnSync(chrome, [
      ...BASE_FLAGS,
      `--virtual-time-budget=${Math.max(WAIT, 3000)}`, `--window-size=${v.width},${v.height}`,
      ...(v.scheme === "dark" ? ["--force-dark-mode", "--blink-settings=preferredColorScheme=0"] : []),
      `--screenshot=${file}`, url,
    ], { encoding: "utf8", timeout: 60000 });
    if (r.status === 0 && fs.existsSync(file)) saved.push(file);
    else console.error(`  could not capture ${name}: ${(r.stderr || "").split("\n")[0]}`);
  }
  console.log(`Saved ${saved.length} first-screen shot(s) to ${OUT}`);
  for (const f of saved) console.log(`  ${f}`);
  console.log(`Note: ${reason || "this Node has no built-in WebSocket (Node 22 or newer gives full-page shots)"}, so these show only the first screen, and themes that use a class (not the system setting) stay light.`);
}

// ---------- main path: Chrome DevTools Protocol ----------
async function cdpShots() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "nomsmin-shot-"));
  const proc = spawn(chrome, [
    ...BASE_FLAGS,
    "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
  ], { stdio: "ignore" });
  let exited = false;
  proc.on("exit", () => { exited = true; });
  const cleanup = () => { try { proc.kill(); } catch {} setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} }, 300); };
  try {
    let port;
    for (let i = 0; i < 100 && !port && !exited; i++) {
      try { port = fs.readFileSync(path.join(profile, "DevToolsActivePort"), "utf8").split("\n")[0].trim(); } catch { await sleep(100); }
    }
    if (!port) throw new Error("Chrome did not start its debugging port");
    let target;
    for (let i = 0; i < 50 && !target; i++) {
      try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page"); } catch {}
      if (!target) await sleep(100);
    }
    if (!target) throw new Error("no page target in Chrome");

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("could not connect to Chrome")); });
    let nextId = 1;
    const pending = new Map();
    const listeners = new Map();
    ws.onmessage = (m) => {
      const msg = JSON.parse(typeof m.data === "string" ? m.data : m.data.toString());
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id); pending.delete(msg.id);
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
      } else if (msg.method) (listeners.get(msg.method) || []).forEach((fn) => fn(msg.params));
    };
    const send = (method, params = {}) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
    const on = (method, fn) => listeners.set(method, [...(listeners.get(method) || []), fn]);
    const once = (method, ms) => new Promise((res) => {
      const t = setTimeout(() => res(null), ms);
      const fn = (p) => { clearTimeout(t); listeners.set(method, (listeners.get(method) || []).filter((f) => f !== fn)); res(p); };
      on(method, fn);
    });

    const problems = new Set();
    on("Runtime.exceptionThrown", (p) => problems.add(`error: ${p.exceptionDetails?.exception?.description?.split("\n")[0] || p.exceptionDetails?.text}`));
    on("Runtime.consoleAPICalled", (p) => { if (p.type === "error") problems.add(`console.error: ${p.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200)}`); });
    on("Log.entryAdded", (p) => { if (p.entry.level === "error") problems.add(`${p.entry.source}: ${p.entry.text}${p.entry.url ? ` (${p.entry.url})` : ""}`.slice(0, 240)); });
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Log.enable");

    const report = { url, at: new Date().toISOString(), reducedMotion: REDUCED, views: [] };
    for (const name of VIEWS) {
      const v = VIEW_DEFS[name];
      await send("Emulation.setDeviceMetricsOverride", { width: v.width, height: v.height, deviceScaleFactor: 1, mobile: v.mobile });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: v.scheme }, { name: "prefers-reduced-motion", value: REDUCED ? "reduce" : "no-preference" }] });
      // next-themes and similar libraries read a saved choice: set it to match this view.
      const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("theme", "${v.scheme}"); } catch (e) {}` });
      const loaded = once("Page.loadEventFired", 30000);
      await send("Page.navigate", { url });
      if (!(await loaded)) problems.add(`${name}: page did not finish loading within 30 s`);
      await sleep(600);
      // Scroll through so content revealed on scroll is shown, then back to the top.
      await send("Runtime.evaluate", { awaitPromise: true, expression: `(async () => {
        const step = Math.max(200, Math.floor(innerHeight * 0.7));
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) { scrollTo(0, y); await new Promise(r => setTimeout(r, 140)); }
        scrollTo(0, document.documentElement.scrollHeight); await new Promise(r => setTimeout(r, 300));
        scrollTo(0, 0);
      })()` });
      await sleep(WAIT);
      const { result } = await send("Runtime.evaluate", { returnByValue: true, expression: `({ h: Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0), overflow: document.documentElement.scrollWidth - innerWidth, title: document.title })` });
      const height = Math.min(Math.max(result.value.h || v.height, v.height), 16000);
      if (result.value.overflow > 1) problems.add(`${name}: page is ${result.value.overflow}px wider than the screen (sideways scroll)`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: v.width, height, scale: 1 } });
      const file = path.join(OUT, `${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      report.views.push({ name, file, width: v.width, height, title: result.value.title });
      await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    }
    report.problems = [...problems];
    fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2) + "\n");
    ws.close();

    console.log(`Saved ${report.views.length} full-page screenshot(s) of ${url} to ${OUT}${REDUCED ? " (reduced motion)" : ""}`);
    for (const v of report.views) console.log(`  ${v.file}  (${v.width}x${v.height})`);
    console.log(report.problems.length ? `Problems found (${report.problems.length}):\n${report.problems.map((p) => `  - ${p}`).join("\n")}` : "No console errors or sideways scroll found.");
    console.log("Next: open each screenshot and check it against references/visual-design.md (ban list, AI template, section rules).");
    return report.problems.length ? 2 : 0;
  } finally {
    cleanup();
  }
}

if (typeof WebSocket === "undefined") {
  fallbackShots();
} else {
  cdpShots().then((code) => setTimeout(() => process.exit(code), 400)).catch((e) => {
    console.error(`Full-page capture failed (${e.message}); falling back to first-screen shots.`);
    fallbackShots("full-page capture failed");
    setTimeout(() => process.exit(1), 400);
  });
}
