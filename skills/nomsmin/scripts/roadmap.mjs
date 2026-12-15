// Nomsmin roadmap: every step from idea to a live, looked-after website, in plain words.
// Node 18+, no dependencies. Used by `blueprint.mjs roadmap` and the Roadmap tab in blueprint.html.
//
// Each step says who does it (you, Nomsmin, or both), roughly how long and what it costs,
// and whether it's a must, recommended, optional or for later. Status comes from evidence in
// docs/nomsmin/ where Nomsmin can see it (built phases, test results, certificate, speed results),
// and from blueprint.json `roadmap.steps` where only the owner knows (`"own.domain": "done"`).

import fs from "node:fs";
import path from "node:path";
import { perfFindings } from "./readiness.mjs";

const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };
const readText = (p) => { try { return fs.readFileSync(p, "utf8"); } catch { return ""; } };

export const PRIORITY = { must: "Must do", recommended: "Recommended", optional: "Optional", later: "After launch" };
export const WHO = { you: "You", nomsmin: "Nomsmin", both: "You + Nomsmin" };
export const STAGES = [
  { id: "decide", label: "1. Decide", plain: "What you're building, for whom, and how you'll know it works." },
  { id: "own", label: "2. Accounts in your name", plain: "Everything the site runs on belongs to you, not to a developer or a tool." },
  { id: "content", label: "3. Words and photos", plain: "The real content. Sites stall here more than anywhere else." },
  { id: "build", label: "4. Build", plain: "Nomsmin builds one tested phase at a time." },
  { id: "check", label: "5. Check before launch", plain: "Prove it works, is safe, and is fast on a real phone." },
  { id: "launch", label: "6. Launch", plain: "Switch it on and make sure people (and Google) can find it." },
  { id: "after", label: "7. After launch", plain: "A site is a garden, not a statue. Small regular care keeps it healthy." },
];

function sellsSomething(bp) {
  return bp.nodes.some((n) => /payment|checkout|order|subscription|invoice|refund/i.test(n.id));
}
function hasPublicForms(bp) {
  return bp.nodes.some((n) => n.type === "action" && n.access !== "staff" && n.access !== "system") || bp.nodes.some((n) => /contact|sign-?up|review|newsletter|booking/i.test(n.id));
}

export function buildRoadmap(bp, { docsDir, phases, track = "advanced" } = {}) {
  const meta = bp.meta || {};
  const rm = meta.roadmap || {};
  const overrides = rm.steps || {};
  const decisions = docsDir ? readText(path.join(docsDir, "decisions.md")) : "";
  const tests = docsDir ? readJson(path.join(docsDir, "test-results.json")) : null;
  const perf = docsDir ? readJson(path.join(docsDir, "perf-results.json")) : null;
  const cert = docsDir ? readJson(path.join(docsDir, "certificate.json")) : null;
  const sells = sellsSomething(bp);
  const basic = track === "basic";
  const steps = [];
  const add = (s) => steps.push(s);

  // 1. Decide
  add({ id: "plan.idea", stage: "decide", title: "Describe the idea and who it's for", why: "Everything else (pages, data, design) is planned from this one sentence.", who: "both", time: "10 min", cost: "Free", priority: "must", auto: true });
  add({ id: "plan.goal", stage: "decide", title: rm.goal ? `Your goal: ${rm.goal}` : "Pick one goal you can count", why: "\"50 bookings a month\" tells you after launch whether the site works. Analytics tracks it from day one.", who: "you", time: "5 min", cost: "Free", priority: "must", auto: Boolean(rm.goal) || /^\s*-?\s*\**goal\**\s*:/im.test(decisions) });
  add({ id: "plan.reality", stage: "decide", title: "Reality check: what it really takes, what to cut from version one", why: "Running costs, legal issues and the hardest part, before any code.", who: "both", time: "10 min", cost: "Free", priority: "must", auto: /##\s*Reality check/i.test(decisions) });
  add({ id: "plan.approve", stage: "decide", title: "Look through the blueprint and say go", why: "The map, the brand and the build plan, all in blueprint.html. Changing a plan is free; changing code isn't.", who: "you", time: "20 min", cost: "Free", priority: "must", auto: bp.nodes.some((n) => n.status !== "planned") });

  // 2. Accounts in your name
  add({ id: "own.domain", stage: "own", title: "Buy the domain in your own name", why: "Turn on auto-renew, the registrar lock and 2FA. A lapsed domain takes the site and email down, and someone else can buy it.", who: "you", time: "15 min", cost: "About $10 to $20 a year", priority: "must" });
  add({ id: "own.hosting", stage: "own", title: "Hosting and database accounts in your name", why: "Vercel plus Neon or Supabase by default. If a freelancer owns them, they own your site.", who: "you", time: "20 min", cost: "Free to start, about $20 to $45 a month with real traffic", priority: "must" });
  add({ id: "own.code", stage: "own", title: "The code lives in your own GitHub account", why: "With 2FA on. You can hand it to any developer later.", who: "you", time: "10 min", cost: "Free", priority: "must" });
  add({ id: "own.email", stage: "own", title: "Email sending account and a business mailbox", why: "Receipts and password resets need a sender (Resend, Postmark) and DNS records so they don't land in spam.", who: "both", time: "30 min", cost: "Free to about $20 a month", priority: basic ? "recommended" : "must" });
  if (sells) add({ id: "own.payments", stage: "own", title: "Payment account in the business's name", why: "Stripe, bKash or SSLCommerz. Verification can take days, so start early. Only you can paste the live keys.", who: "you", time: "1 hour, plus waiting for approval", cost: "Per-sale fees only", priority: "must" });

  // 3. Content
  add({ id: "content.plan", stage: "content", title: "Content list for every page", why: "Nomsmin drafts docs/nomsmin/content-plan.md: each page's text and photos, and who provides them. You fill in what only you know.", who: "both", time: "1 to 3 hours", cost: "Free", priority: "must", auto: Boolean(docsDir) && fs.existsSync(path.join(docsDir, "content-plan.md")) });
  add({ id: "content.voice", stage: "content", title: "How the site should sound", why: "Three words for the tone (for example: warm, plain, expert) so every page reads like one person wrote it.", who: "you", time: "10 min", cost: "Free", priority: "recommended" });
  add({ id: "content.photos", stage: "content", title: "Photos you own or have a licence for", why: "Your own photos beat stock. Never copy images from other sites: it's a legal risk and looks fake.", who: "you", time: "Varies", cost: "Free to a photographer's fee", priority: "must" });
  add({ id: "content.legal", stage: "content", title: "Have the legal pages reviewed", why: "Nomsmin writes privacy, terms, refund and cookie pages as editable drafts. A lawyer (or a trusted template service) should check them.", who: "you", time: "1 to 2 hours", cost: "Free to a lawyer's fee", priority: sells ? "must" : "recommended" });

  // 4. Build: one step per phase
  for (let i = 0; i < (phases || []).length; i++) {
    const items = bp.nodes.filter((n) => n.phase === i);
    const done = items.length > 0 && items.every((n) => n.status === "built" || n.status === "tested");
    const started = items.some((n) => n.status !== "planned");
    add({ id: `build.phase-${i}`, stage: "build", title: `Phase ${i}: ${phases[i]}`, why: items.length ? `${items.filter((n) => n.status === "built" || n.status === "tested").length} of ${items.length} pieces built.` : "Planning and setup.", who: i === 0 ? "both" : "nomsmin", time: i === 0 ? "1 session" : "1 to 3 sessions", cost: "Free", priority: "must", auto: i === 0 ? started || done : done, inProgress: started && !done });
  }

  // 5. Check before launch
  const testsOk = tests && Array.isArray(tests.checks) && tests.checks.length > 0 && !tests.checks.some((c) => c.status === "fail");
  const misses = perfFindings(perf).filter((f) => !f.waived);
  const pagesOk = perf && (perf.pages || []).length > 0 && !misses.some((f) => f.area === "speed");
  const loadOk = perf && (perf.load || []).length > 0 && !misses.some((f) => f.area === "scalability");
  add({ id: "check.tests", stage: "check", title: "Feature tests pass", why: "One test per page and action proves the main flows work after every change.", who: "nomsmin", time: "Built into each phase", cost: "Free", priority: "must", auto: Boolean(testsOk) });
  add({ id: "check.security", stage: "check", title: "Security check passed and certified", why: "The attack suite, fixes and retests, then a certificate the owner can show.", who: "nomsmin", time: "1 session", cost: "Free", priority: "must", auto: Boolean(cert && Date.parse(cert.valid_until) > Date.now()) });
  add({ id: "check.speed", stage: "check", title: "Fast on a cheap phone", why: "Lighthouse on the key pages against the budgets (page shows in 2.5 s, no jumping layout).", who: "nomsmin", time: "30 min", cost: "Free", priority: "must", auto: Boolean(pagesOk) });
  add({ id: "check.load", stage: "check", title: "Load test on staging", why: "Many visitors at once (a sale, a post going viral) without slowing down or erroring.", who: "nomsmin", time: "15 min", cost: "Free", priority: basic ? "optional" : "must", auto: Boolean(loadOk) });
  add({ id: "check.devices", stage: "check", title: "Try it on real phones and browsers", why: "Safari on an iPhone, Chrome on a cheap Android, Firefox, and Safari on a Mac. Emulators miss things.", who: "you", time: "30 min", cost: "Free", priority: "must" });
  add({ id: "check.placeholders", stage: "check", title: "No placeholder text or demo data left", why: "\"Lorem ipsum\", \"Your headline here\" and sample products on a live site lose trust instantly.", who: "nomsmin", time: "Automatic", cost: "Free", priority: "must" });
  add({ id: "check.links", stage: "check", title: "No broken links", why: "Every menu, footer and button link goes somewhere real.", who: "nomsmin", time: "Automatic", cost: "Free", priority: "must" });
  add({ id: "check.people", stage: "check", title: "Three people try the main task", why: "Watch them book, buy or sign up without help. Where they hesitate is what to fix.", who: "you", time: "1 hour", cost: "Free (or a coffee each)", priority: "recommended" });

  // 6. Launch
  add({ id: "launch.analytics", stage: "launch", title: "Analytics on, tracking your goal", why: "Privacy-friendly analytics after cookie consent, with your goal as an event. Without it you can't tell if the site works.", who: "nomsmin", time: "Built in Phase 7", cost: "Free tier (Plausible, Umami or PostHog)", priority: "must" });
  add({ id: "launch.spam", stage: "launch", title: "Spam protection on public forms", why: "A hidden honeypot field plus Cloudflare Turnstile on contact, sign-up and review forms. Rate limits alone don't stop bots.", who: "nomsmin", time: "Built in", cost: "Free", priority: hasPublicForms(bp) ? "must" : "recommended" });
  add({ id: "launch.golive", stage: "launch", title: "Go-live switches", why: "Live payment keys (you paste them), the domain and HTTPS, search engines allowed, test data removed, backups on.", who: "both", time: "1 hour", cost: "Free", priority: "must" });
  add({ id: "launch.search", stage: "launch", title: "Tell Google and Bing the site exists", why: "Verify the site in Google Search Console and Bing Webmaster Tools, submit the sitemap, and check how links look when shared.", who: "you", time: "20 min", cost: "Free", priority: "must" });
  add({ id: "launch.local", stage: "launch", title: "Google Business Profile", why: "For a local business (gym, salon, clinic, restaurant): this is how people find you on Maps. Skip if you're online only.", who: "you", time: "30 min, plus verification", cost: "Free", priority: "optional" });
  add({ id: "launch.announce", stage: "launch", title: "Tell people", why: "Who to tell first, where to post, and a first offer or reason to visit now.", who: "you", time: "1 hour", cost: "Free", priority: "optional" });

  // 7. After launch
  add({ id: "after.weekly", stage: "after", title: "Weekly: glance at errors and failed jobs", why: "The Maintenance tab and error alerts. Five minutes catches problems before customers do.", who: "both", time: "5 min a week", cost: "Free", priority: "later" });
  add({ id: "after.monthly", stage: "after", title: "Monthly: updates and your goal", why: "Apply dependency updates (Renovate or Dependabot opens them), and check the goal in analytics.", who: "both", time: "30 min a month", cost: "Free", priority: "later" });
  add({ id: "after.quarterly", stage: "after", title: "Every 3 months: test a backup, re-run the security check, review staff access", why: "A backup you've never restored isn't a backup. The security certificate lasts 90 days on purpose. Remove staff who left and rotate API keys.", who: "both", time: "1 hour", cost: "Free", priority: "later" });
  add({ id: "after.yearly", stage: "after", title: "Yearly: domain renewal and legal pages", why: "Check auto-renew is still on and the card on file works, and have the legal pages re-read against any new rules.", who: "both", time: "2 hours", cost: "Domain renewal", priority: "later" });
  add({ id: "after.feedback", stage: "after", title: "Collect feedback and plan version 2", why: "A simple feedback form, and a \"next features\" list in the blueprint built from what real users ask for.", who: "both", time: "Ongoing", cost: "Free", priority: "later" });
  add({ id: "after.retention", stage: "after", title: "Decide how long to keep data", why: "Orders (for tax), logs and deleted accounts each get a time limit, written into the privacy page.", who: "both", time: "20 min", cost: "Free", priority: sells ? "recommended" : "later" });
  add({ id: "after.outage", stage: "after", title: "An outage notice you can switch on", why: "A maintenance banner from admin, so customers see \"we'll be right back\" instead of an error.", who: "nomsmin", time: "Built in", cost: "Free", priority: "later" });

  for (const s of steps) {
    const o = overrides[s.id];
    s.status = o === "done" || o === "skip" ? (o === "skip" ? "skipped" : "done") : s.auto ? "done" : s.inProgress ? "doing" : "todo";
    delete s.auto; delete s.inProgress;
  }
  const counted = steps.filter((s) => s.status !== "skipped" && s.priority !== "later");
  const done = counted.filter((s) => s.status === "done").length;
  const next = steps.find((s) => s.priority === "must" && (s.status === "todo" || s.status === "doing")) || steps.find((s) => s.status === "todo" && s.priority !== "later");
  return { goal: rm.goal || "", stages: STAGES, steps, progress: { done, total: counted.length, pct: counted.length ? Math.round((done / counted.length) * 100) : 0 }, next: next ? next.id : null };
}

export function renderRoadmapMd(rm, site) {
  const mark = { done: "[x]", skipped: "[-]", doing: "[~]", todo: "[ ]" };
  const L = [`# Your roadmap: ${site}`, "", `Everything between the idea and a live, looked-after website. ${rm.progress.done} of ${rm.progress.total} launch steps done (${rm.progress.pct}%).`];
  if (rm.goal) L.push("", `**Goal:** ${rm.goal}`);
  const next = rm.steps.find((s) => s.id === rm.next);
  if (next) L.push("", `**Next step:** ${next.title} (${WHO[next.who]}).`);
  L.push("", "`[x]` done · `[~]` in progress · `[ ]` to do · `[-]` skipped. Mark a step done or skipped in blueprint.json under `roadmap.steps` (for example `\"own.domain\": \"done\"`), then run `blueprint.mjs roadmap` again.");
  for (const st of rm.stages) {
    const mine = rm.steps.filter((s) => s.stage === st.id);
    if (!mine.length) continue;
    L.push("", `## ${st.label}`, `_${st.plain}_`, "", "| | Step | Who | Time | Cost | Priority |", "| --- | --- | --- | --- | --- | --- |");
    for (const s of mine) L.push(`| ${mark[s.status]} | **${s.title}**<br>${s.why} | ${WHO[s.who]} | ${s.time} | ${s.cost} | ${PRIORITY[s.priority]} |`);
  }
  L.push("", "_Times and costs are rough guides for a small site in 2026. Check current prices with each provider._");
  return L.join("\n") + "\n";
}
