import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bpScript = path.join(root, "skills", "nomsmin", "scripts", "blueprint.mjs");
const scanScript = path.join(root, "skills", "nomsmin", "scripts", "scan-project.mjs");
const compScript = path.join(root, "skills", "nomsmin", "scripts", "check-companions.mjs");
const tokenScript = path.join(root, "skills", "nomsmin", "scripts", "check-tokens.mjs");
const exampleBp = path.join(root, "skills", "nomsmin", "assets", "blueprint-example.json");
const exampleDir = path.join(root, "examples", "atishop");
const evalProject = path.join(root, "skills", "nomsmin", "evals", "existing-site-gap-report", "files", "project");

const runNode = (script, args = []) =>
  spawnSync(process.execPath, [script, ...args], { encoding: "utf8", cwd: root });

function tmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test("blueprint validate accepts the example blueprint with full brand schema", () => {
  const r = runNode(bpScript, ["validate", exampleBp]);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.match(r.stdout, /No problems found/);
});

test("blueprint theme-css emits light/dark tokens, fluid clamp() typography, Tailwind v4 bridge and reduced motion", () => {
  const dir = tmpDir("nomsmin-css-");
  try {
    const outFile = path.join(dir, "theme.css");
    const r = runNode(bpScript, ["theme-css", exampleBp, "--out", outFile]);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const css = fs.readFileSync(outFile, "utf8");
    assert.match(css, /--bg: #ffffff;/);
    assert.match(css, /\[data-theme="dark"\]/);
    assert.match(css, /@theme inline/);
    assert.match(css, /--type-h1-size: clamp\(/);
    for (const role of ["display", "h1", "h2", "h3", "body1", "body2", "paragraph", "caption"]) {
      assert.match(css, new RegExp(`\\.type-${role}\\b`), `missing .type-${role}`);
      assert.match(css, new RegExp(`--type-${role}-size:`), `missing --type-${role}-size`);
    }
    assert.match(css, /prefers-reduced-motion: reduce/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("blueprint render includes Brand Studio v2, Maintenance Console, inline node editor, and markdown type scale", () => {
  const dir = tmpDir("nomsmin-render-");
  try {
    const r = runNode(bpScript, ["render", exampleDir, "--out", dir]);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const html = fs.readFileSync(path.join(dir, "blueprint.html"), "utf8");
    const md = fs.readFileSync(path.join(dir, "blueprint.md"), "utf8");
    assert.match(html, /data-view="brand"/);
    assert.match(html, /data-view="maintenance"/);
    assert.match(html, /Auto-generate dark palette/);
    assert.match(html, /Quick presets:/);
    assert.match(html, /Maintenance Console/);
    assert.match(html, /Edit node/);
    assert.match(html, /INC-01/);
    assert.match(md, /### Type scale/);
    assert.match(md, /### Contrast/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Coding Brain CLI: impact, context, and session brief work with zero dependencies", () => {
  const imp = runNode(bpScript, ["impact", exampleDir, "action.order.refund"]);
  assert.equal(imp.status, 0, imp.stderr || imp.stdout);
  assert.match(imp.stdout, /payments:refund/);
  assert.match(imp.stdout, /authz\.action\.order\.refund/);
  assert.match(imp.stdout, /src\/modules\/payments\/actions\.ts/);

  const ctx = runNode(bpScript, ["context", exampleDir, "--phase", "5"]);
  assert.equal(ctx.status, 0, ctx.stderr || ctx.stdout);
  assert.match(ctx.stdout, /references\/payments-events\.md/);
  assert.match(ctx.stdout, /ponytail/);

  const br = runNode(bpScript, ["brief", exampleDir]);
  assert.equal(br.status, 0, br.stderr || br.stdout);
  assert.match(br.stdout, /# Session Brief: Atishop/);
  assert.ok(Buffer.byteLength(br.stdout, "utf8") < 2048, "session brief should stay under 2 KB");
});

test("blueprint check/drift catches missing symbol guard, thin-page DB imports, unplanned API routes, and preserves brand", () => {
  const dir = tmpDir("nomsmin-check-");
  try {
    const docsDir = path.join(dir, "docs", "nomsmin");
    fs.mkdirSync(docsDir, { recursive: true });
    fs.mkdirSync(path.join(dir, "src", "app", "admin"), { recursive: true });
    fs.mkdirSync(path.join(dir, "src", "app", "api", "secret"), { recursive: true });
    fs.mkdirSync(path.join(dir, "src", "modules", "orders"), { recursive: true });

    const bp = {
      nomsmin_blueprint: 1,
      site: "TestShop",
      updated: "2026-12-13",
      brand: {
        name: "TestShop",
        mode: "auto",
        fonts: { display: "Fraunces", body: "Inter", mono: "DM Mono" },
        colors: { background: "#ffffff", text: "#111111", muted: "#555555", primary: "#1d4ed8", accent: "#0f766e" },
        dark: { background: "#111111", text: "#f5f5f5", muted: "#a3a3a3", primary: "#93c5fd", accent: "#5eead4" },
      },
      nodes: [
        { id: "page.home", type: "page", label: "Home", area: "storefront", route: "/", file: "src/app/page.tsx", phase: 1, status: "planned", about: "Home." },
        { id: "page.admin", type: "page", label: "Admin", area: "admin", route: "/admin", file: "src/app/admin/page.tsx", phase: 2, status: "planned", about: "Admin." },
        { id: "action.refund", type: "action", label: "Refund", area: "admin", file: "src/modules/orders/actions.ts", symbol: "refundOrder", phase: 5, status: "planned", about: "Refund." },
        { id: "perm.orders", type: "permission", label: "orders:refund", area: "system", phase: 2, status: "planned", about: "Refund perm." },
      ],
      links: [
        ["page.admin", "requires", "perm.orders"],
        ["action.refund", "requires", "perm.orders"],
      ],
    };
    const bpPath = path.join(docsDir, "blueprint.json");
    fs.writeFileSync(bpPath, JSON.stringify(bp, null, 2));

    // Home page violates thin-page rule by importing @/lib/db directly
    fs.writeFileSync(path.join(dir, "src", "app", "page.tsx"), 'import { db } from "@/lib/db";\nexport default function Home() { return null; }\n');
    fs.writeFileSync(path.join(dir, "src", "app", "admin", "page.tsx"), "export default function Admin() { return null; }\n");
    fs.writeFileSync(path.join(dir, "src", "app", "api", "secret", "route.ts"), "export async function POST() { return new Response('ok'); }\n");
    // Symbol refundOrder only mentions permission inside a comment, not a guard call
    fs.writeFileSync(path.join(dir, "src", "modules", "orders", "actions.ts"), "export async function refundOrder() {\n  // TODO: orders:refund\n  return true;\n}\n");

    const r = runNode(bpScript, ["check", dir, "--update"]);
    assert.equal(r.status, 2);
    assert.match(r.stdout, /orders:refund/);
    assert.match(r.stdout, /src\/app\/api\/secret\/route\.ts/);
    assert.match(r.stdout, /Pages importing the database directly/);

    const dr = runNode(bpScript, ["drift", dir]);
    assert.equal(dr.status, 2);
    assert.match(dr.stdout, /Thin-page rule/);

    // Verify brand survived writeBlueprint() intact
    const after = JSON.parse(fs.readFileSync(bpPath, "utf8"));
    assert.equal(after.brand?.name, "TestShop");
    assert.equal(after.brand?.colors?.primary, "#1d4ed8");
    assert.equal(after.nodes.find((n) => n.id === "action.refund").status, "planned");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Scaffolder, Proof Engine (scaffold-tests + ingest-results), Maintenance Console, Token Linter & Release Gate", () => {
  const dir = tmpDir("nomsmin-v1-");
  try {
    const docsDir = path.join(dir, "docs", "nomsmin");
    fs.mkdirSync(docsDir, { recursive: true });
    fs.copyFileSync(exampleBp, path.join(docsDir, "blueprint.json"));

    // 1. Deterministic scaffold generates permissions.ts, theme.css, incidents.ts
    const sc = runNode(bpScript, ["scaffold", dir]);
    assert.equal(sc.status, 0, sc.stderr || sc.stdout);
    assert.ok(fs.existsSync(path.join(dir, "src", "lib", "auth", "permissions.ts")));
    assert.ok(fs.existsSync(path.join(dir, "src", "styles", "theme.css")));
    assert.ok(fs.existsSync(path.join(dir, "src", "lib", "maintenance", "incidents.ts")));

    // 2. Token linter passes on theme.css, fails on raw hex in UI component
    assert.equal(runNode(tokenScript, [dir]).status, 0);
    fs.mkdirSync(path.join(dir, "src", "components"), { recursive: true });
    const badCard = path.join(dir, "src", "components", "BadCard.tsx");
    fs.writeFileSync(badCard, 'export const Bad = () => <div style={{ color: "#ff0000" }}>hi</div>;\n');
    const tokFail = runNode(tokenScript, [dir]);
    assert.equal(tokFail.status, 2);
    assert.match(tokFail.stdout, /#ff0000/);
    fs.unlinkSync(badCard);
    assert.equal(runNode(tokenScript, [dir]).status, 0);

    // 3. scaffold-tests + ingest-results
    const specFile = path.join(dir, "tests", "security", "attack.spec.ts");
    const st = runNode(bpScript, ["scaffold-tests", dir, "--out", specFile]);
    assert.equal(st.status, 0, st.stderr || st.stdout);
    assert.match(fs.readFileSync(specFile, "utf8"), /\[authz\.action\.order\.refund\]/);

    const vitestJson = path.join(dir, "vitest-report.json");
    fs.writeFileSync(vitestJson, JSON.stringify({
      testResults: [{
        name: specFile,
        assertionResults: [
          { title: "[authz.action.order.refund] rejects unauthorized caller", fullName: "authorization [authz.action.order.refund]", status: "passed" },
          { title: "[secrets.bundle] no secrets in client bundle", fullName: "secrets [secrets.bundle]", status: "passed" },
        ],
      }],
    }));
    const ing = runNode(bpScript, ["ingest-results", dir, vitestJson, "--target", "https://staging.atishop.test"]);
    assert.equal(ing.status, 0, ing.stderr || ing.stdout);
    const secRes = JSON.parse(fs.readFileSync(path.join(docsDir, "security-results.json"), "utf8"));
    assert.equal(secRes.checks.length, 2);
    assert.equal(secRes.checks[0].id, "authz.action.order.refund");
    assert.equal(secRes.checks[0].status, "pass");

    // 4. Plain-language Maintenance Console: add -> blocks gate -> resolve with lesson -> appends lessons.md
    const incAdd = runNode(bpScript, ["incident", "add", dir, "--node", "action.order.place", "--who", "Customer usr_8f2a", "--what", "clicked Place Order", "--cause", "bKash timeout", "--severity", "high"]);
    assert.equal(incAdd.status, 0, incAdd.stderr || incAdd.stdout);
    assert.match(incAdd.stdout, /Customer usr_8f2a clicked Place Order/);

    const gateFail = runNode(bpScript, ["gate", dir]);
    assert.equal(gateFail.status, 2);
    assert.match(gateFail.stdout, /open high\/critical maintenance incident/);

    const incRes = runNode(bpScript, ["incident", "resolve", dir, "INC-01", "--fix", "Added timeout", "--commit", "abc1234", "--lesson", "Always set AbortSignal.timeout on payment calls."]);
    assert.equal(incRes.status, 0, incRes.stderr || incRes.stdout);
    assert.match(fs.readFileSync(path.join(docsDir, "lessons.md"), "utf8"), /Always set AbortSignal\.timeout/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("ingest-results merges into security-results.json: keeps manual checks and accepted risks, a skipped test never overwrites, a fail wins", () => {
  const dir = tmpDir("nomsmin-ingest-");
  try {
    const docsDir = path.join(dir, "docs", "nomsmin");
    fs.mkdirSync(docsDir, { recursive: true });
    fs.copyFileSync(exampleBp, path.join(docsDir, "blueprint.json"));
    const resultsPath = path.join(docsDir, "security-results.json");
    fs.writeFileSync(resultsPath, JSON.stringify({
      tool: "manual", target: "https://staging.example.test", ran_at: "2026-12-12T10:00:00Z",
      checks: [
        { id: "secrets.history-scan", title: "gitleaks over full history", category: "secrets", severity: "high", status: "pass", evidence: "gitleaks report" },
        { id: "network.csp", title: "CSP report-only", category: "network", severity: "medium", status: "accepted", accepted_by: "Owner", evidence: "signed off" },
        { id: "injection.xss", title: "Stored XSS inert", category: "injection", severity: "high", status: "pass", evidence: "manual payloads" },
        { id: "auth.rate-limit", title: "Login rate limit", category: "auth", severity: "high", status: "accepted", accepted_by: "Owner", evidence: "signed off" },
      ],
    }));
    const report = path.join(dir, "report.json");
    fs.writeFileSync(report, JSON.stringify({ testResults: [{ name: path.join(dir, "tests", "a.spec.ts"), assertionResults: [
      { title: "[authz.action.order.refund] refund needs permission", status: "passed" },
      { title: "[authz.action.order.refund] refund needs permission (retry)", status: "failed" },
      { title: "[injection.xss] stored XSS inert", status: "skipped" },
      { title: "[auth.rate-limit] login rate limit", status: "failed" },
    ] }] }));
    const ing = runNode(bpScript, ["ingest-results", dir, report]);
    assert.equal(ing.status, 0, ing.stderr || ing.stdout);
    const byId = Object.fromEntries(JSON.parse(fs.readFileSync(resultsPath, "utf8")).checks.map((c) => [c.id, c]));
    assert.equal(byId["secrets.history-scan"].status, "pass", "manual check kept");
    assert.equal(byId["network.csp"].status, "accepted", "accepted risk kept");
    assert.equal(byId["network.csp"].accepted_by, "Owner");
    assert.equal(byId["injection.xss"].status, "pass", "a skipped test never overwrites an earlier result");
    assert.equal(byId["authz.action.order.refund"].status, "fail", "a fail wins over a pass for the same id");
    assert.equal(byId["auth.rate-limit"].status, "fail", "a test that now fails replaces an accepted risk");
    assert.match(byId["auth.rate-limit"].note, /accepted risk/);
    assert.equal(JSON.parse(fs.readFileSync(resultsPath, "utf8")).target, "https://staging.example.test");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("End-to-end dogfood: Basic build full lifecycle (init-lean -> scaffold -> build -> drift -> ingest -> certify -> gate --certified)", () => {
  // Verify all 4 site types generate valid, zero-error blueprints
  for (const kind of ["store", "saas", "booking", "content"]) {
    const d = tmpDir(`nomsmin-lean-${kind}-`);
    try {
      const init = runNode(bpScript, ["init-lean", d, "--name", `Demo ${kind}`, "--type", kind, "--preset", "warm-craft"]);
      assert.equal(init.status, 0, `${kind} init-lean failed: ${init.stderr || init.stdout}`);
      const val = runNode(bpScript, ["validate", d]);
      assert.equal(val.status, 0, `${kind} validate failed: ${val.stderr || val.stdout}`);
      assert.match(val.stdout, /No problems found/);
    } finally {
      fs.rmSync(d, { recursive: true, force: true });
    }
  }

  // Full Phase 0 -> Phase 4 dogfood build of a Basic store (init-lean is kept as the Basic alias)
  const dir = tmpDir("nomsmin-dogfood-");
  try {
    // Phase 0: init-lean generates blueprint.json + blueprint.html + blueprint.md
    assert.equal(runNode(bpScript, ["init-lean", dir, "--name", "PixelKit", "--type", "store", "--preset", "swiss-saas"]).status, 0);
    const html = fs.readFileSync(path.join(dir, "docs", "nomsmin", "blueprint.html"), "utf8");
    assert.match(html, /Basic build/);

    // Context router at Basic level stays minimal
    const ctx1 = runNode(bpScript, ["context", dir, "--phase", "1"]);
    assert.equal(ctx1.status, 0);
    assert.match(ctx1.stdout, /basic-build\.md/);
    assert.match(ctx1.stdout, /motion\.md/);
    assert.match(ctx1.stdout, /Motion level for this site: \*\*basic\*\*/);
    assert.doesNotMatch(ctx1.stdout, /deployment-ops\.md/);

    // Phase 1: scaffold emits theme.css + permissions.ts + incidents.ts + branded starter src/app/page.tsx
    assert.equal(runNode(bpScript, ["scaffold", dir]).status, 0);
    assert.ok(fs.existsSync(path.join(dir, "src", "app", "page.tsx")));
    assert.ok(fs.existsSync(path.join(dir, "src", "styles", "motion.css")));
    assert.ok(fs.existsSync(path.join(dir, "src", "components", "motion", "reveal.tsx")));
    assert.ok(!fs.existsSync(path.join(dir, "src", "lib", "motion.ts")), "Basic needs no animation library");
    assert.match(fs.readFileSync(path.join(dir, "src", "app", "page.tsx"), "utf8"), /className="[^"]*\benter\b/);
    assert.equal(runNode(tokenScript, [dir]).status, 0);

    // Phase 2 & 3: build all planned files cleanly with real requirePermission() guards
    const write = (rel, body) => {
      const p = path.join(dir, rel);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, body);
    };
    write("src/app/(account)/sign-in/page.tsx", "export default function SignIn() { return null; }\n");
    write("src/app/admin/page.tsx", "export default function Admin() { return null; }\n");
    write("src/app/(site)/p/[slug]/page.tsx", "export default function Product() { return null; }\n");
    write("src/app/(site)/checkout/page.tsx", "export default function Checkout() { return null; }\n");
    write("src/app/(account)/account/page.tsx", "export default function Account() { return null; }\n");
    write("src/modules/products/actions.ts", 'export async function saveProduct(actor: any) { await requirePermission(actor, "products:edit"); return { ok: true }; }\n');
    write("src/modules/orders/actions.ts", "export async function startCheckout() { return { ok: true }; }\n");
    write("src/app/api/webhooks/payments/route.ts", "export async function POST() { return new Response('ok'); }\n");

    const chk = runNode(bpScript, ["check", dir, "--update"]);
    assert.equal(chk.status, 0, chk.stderr || chk.stdout);
    const dr = runNode(bpScript, ["drift", dir]);
    assert.equal(dr.status, 0, dr.stderr || dr.stdout);

    // Phase 4: scaffold-tests -> ingest-results (passing all required checks) -> certify -> verify -> gate --certified
    const specFile = path.join(dir, "tests", "security", "attack.spec.ts");
    assert.equal(runNode(bpScript, ["scaffold-tests", dir, "--out", specFile]).status, 0);

    const vitestJson = path.join(dir, "vitest-report.json");
    fs.writeFileSync(vitestJson, JSON.stringify({
      testResults: [{
        name: specFile,
        assertionResults: [
          { title: "[authz.action.product.save] rejects unauthorized caller", status: "passed" },
          { title: "[verify.action.payment.webhook] rejects forged and replays safely", status: "passed" },
          { title: "[idor.table.order] blocks cross-user order access", status: "passed" },
          { title: "[auth.rate-limit] login rate limit works", status: "passed" },
          { title: "[injection.xss] stored XSS inert", status: "passed" },
          { title: "[network.headers] CSP and HSTS set", status: "passed" },
          { title: "[secrets.bundle] no leaked keys", status: "passed" },
          { title: "[api.validation] unknown fields rejected", status: "passed" },
        ],
      }],
    }));
    assert.equal(runNode(bpScript, ["ingest-results", dir, vitestJson, "--target", "https://pixelkit.test"]).status, 0);
    const cert = runNode(bpScript, ["certify", dir]);
    assert.equal(cert.status, 0, cert.stderr || cert.stdout);
    assert.equal(runNode(bpScript, ["certify", dir, "--verify"]).status, 0);
    const gate = runNode(bpScript, ["gate", dir, "--certified"]);
    assert.equal(gate.status, 0, gate.stderr || gate.stdout);
    assert.match(gate.stdout, /GATE PASSED/);

    // Session brief reports the Basic level
    const br = runNode(bpScript, ["brief", dir]);
    assert.equal(br.status, 0);
    assert.match(br.stdout, /Basic build \(5 phases\)/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("scan-project detects conflicts and red flags in eval fixture", () => {
  const r = runNode(scanScript, [evalProject]);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const data = JSON.parse(r.stdout);
  assert.equal(data.mode, "existing");
  assert.ok(data.conflicts.some((c) => c.id === "multiple-user-tables"));
  assert.ok(data.redFlags.some((f) => f.id === "client-only-role-check"));
  assert.ok(data.redFlags.some((f) => f.id === "env-not-ignored" || f.id === "env-committed"));
});

test("check-companions reports all recommended companions synced with installer", () => {
  const r = runNode(compScript, [root]);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const data = JSON.parse(r.stdout);
  for (const key of ["impeccable", "emil-kowalski", "ponytail", "rea", "graphify", "stageshow", "ui-ux-pro-max", "egm"]) {
    assert.ok(Array.isArray(data.installed[key]), `missing companion key: ${key}`);
  }
});

test("SKILL.md frontmatter, versions, marketplace, README badge and CHANGELOG stay in sync", () => {
  const skill = fs.readFileSync(path.join(root, "skills", "nomsmin", "SKILL.md"), "utf8");
  const fm = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  const name = fm.match(/^name:\s*(.+)$/m)?.[1]?.trim();
  const desc = fm.match(/^description:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const ver = fm.match(/version:\s*"?([\d.]+)/)?.[1];
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
  const plugin = JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin", "plugin.json"), "utf8")).version;
  const mkt = JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin", "marketplace.json"), "utf8")).plugins?.[0]?.version;
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const changelog = fs.readFileSync(path.join(root, "skills", "nomsmin", "CHANGELOG.md"), "utf8");

  assert.equal(name, "nomsmin");
  assert.ok(desc.length > 0 && desc.length <= 1024, `description length ${desc.length}`);
  assert.equal(ver, pkg);
  assert.equal(ver, plugin);
  assert.equal(ver, mkt);
  for (const m of [".codex-plugin/plugin.json", ".cursor-plugin/plugin.json", ".kimi-plugin/plugin.json", "gemini-extension.json"]) {
    const o = JSON.parse(fs.readFileSync(path.join(root, m), "utf8"));
    assert.equal(o.version, ver, `${m} version`);
    assert.equal(o.name, "nomsmin", `${m} name`);
    if (m !== "gemini-extension.json") assert.equal(o.skills, "./skills/", `${m} skills path`);
  }
  const codexMkt = JSON.parse(fs.readFileSync(path.join(root, ".agents", "plugins", "marketplace.json"), "utf8"));
  assert.equal(codexMkt.plugins[0].name, "nomsmin");
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).pi, { skills: ["./skills"] });
  assert.ok(readme.includes(`version-${ver}-`), "README badge version mismatch");
  assert.ok(changelog.includes(`## ${ver}`), "CHANGELOG missing version entry");
});

test("init --level places starter nodes in the right phases and sets the matching motion level", () => {
  const expect = {
    basic: { phases: 5, account: 3, admin: 2, motionTs: false },
    intermediate: { phases: 7, account: 5, admin: 3, motionTs: true },
    advanced: { phases: 10, account: 7, admin: 3, motionTs: true },
  };
  for (const [level, e] of Object.entries(expect)) {
    const d = tmpDir(`nomsmin-level-${level}-`);
    try {
      const init = runNode(bpScript, ["init", d, "--name", `Demo ${level}`, "--type", "store", "--level", level]);
      assert.equal(init.status, 0, init.stderr || init.stdout);
      assert.match(init.stdout, new RegExp(`${e.phases} phases`));
      const bp = JSON.parse(fs.readFileSync(path.join(d, "docs", "nomsmin", "blueprint.json"), "utf8"));
      assert.equal(bp.track, level);
      assert.equal(bp.brand.motion.level, level);
      const phaseOf = (id) => bp.nodes.find((n) => n.id === id).phase;
      assert.equal(phaseOf("page.account"), e.account, `${level}: account page phase`);
      assert.equal(phaseOf("page.admin"), e.admin, `${level}: admin page phase`);
      assert.equal(phaseOf("page.sign-in"), 2);
      assert.ok(bp.nodes.every((n) => n.phase <= e.phases - 1));
      assert.equal(runNode(bpScript, ["validate", d]).status, 0);
      assert.equal(runNode(bpScript, ["scaffold", d]).status, 0);
      assert.equal(fs.existsSync(path.join(d, "src", "lib", "motion.ts")), e.motionTs);
      const css = fs.readFileSync(path.join(d, "src", "styles", "theme.css"), "utf8");
      assert.match(css, new RegExp(`level: ${level}`));
      assert.match(css, /--enter-blur: 4px;/);
      assert.match(css, /--enter-blur: 0px;/, "reduced motion turns the blur off");
      const ctx = runNode(bpScript, ["context", d, "--phase", String(e.phases - 1)]);
      assert.equal(ctx.status, 0, ctx.stderr || ctx.stdout);
      assert.equal(runNode(bpScript, ["context", d, "--phase", String(e.phases)]).status, 1, "phase past the level's last phase is refused");
    } finally {
      fs.rmSync(d, { recursive: true, force: true });
    }
  }
  // default level comes from the site type
  const d = tmpDir("nomsmin-level-default-");
  try {
    assert.equal(runNode(bpScript, ["init", d, "--type", "saas"]).status, 0);
    assert.equal(JSON.parse(fs.readFileSync(path.join(d, "docs", "nomsmin", "blueprint.json"), "utf8")).track, "advanced");
  } finally {
    fs.rmSync(d, { recursive: true, force: true });
  }
});

test("old track names still load: lean is Basic, full or no track is Advanced", () => {
  const d = tmpDir("nomsmin-oldtrack-");
  try {
    assert.equal(runNode(bpScript, ["init", d, "--type", "store", "--level", "basic"]).status, 0);
    const file = path.join(d, "docs", "nomsmin", "blueprint.json");
    const bp = JSON.parse(fs.readFileSync(file, "utf8"));
    bp.track = "lean"; delete bp.brand.motion.level;
    fs.writeFileSync(file, JSON.stringify(bp));
    assert.match(runNode(bpScript, ["brief", d]).stdout, /Basic build/);
    assert.match(runNode(bpScript, ["theme-css", d]).stdout, /level: basic/);
    delete bp.track;
    fs.writeFileSync(file, JSON.stringify(bp));
    assert.match(runNode(bpScript, ["brief", d]).stdout, /Advanced build \(10 phases\)/);
  } finally {
    fs.rmSync(d, { recursive: true, force: true });
  }
});

test("fluid type sizes grow evenly between a 360px and a 1440px screen", () => {
  const d = tmpDir("nomsmin-fluid-");
  try {
    assert.equal(runNode(bpScript, ["init", d, "--type", "content"]).status, 0);
    const css = runNode(bpScript, ["theme-css", d]).stdout;
    // display: 2.75rem -> 5.5rem over 67.5rem of screen width
    assert.match(css, /--type-display-size: clamp\(2\.75rem, calc\(2\.75rem \+ 0\.04074 \* \(100vw - 22\.5rem\)\), 5\.5rem\);/);
    assert.doesNotMatch(css, /\+ 0\.8vw/);
    const page = runNode(bpScript, ["scaffold", d]);
    assert.equal(page.status, 0);
    const home = fs.readFileSync(path.join(d, "src", "app", "page.tsx"), "utf8");
    assert.match(home, /type-display/);
    assert.doesNotMatch(home, /Built with Nomsmin/, "no tool credit in the starter page");
  } finally {
    fs.rmSync(d, { recursive: true, force: true });
  }
});

test("screenshot.mjs prints usage without needing a browser", () => {
  const r = runNode(path.join(root, "skills", "nomsmin", "scripts", "screenshot.mjs"), ["--help"]);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.match(r.stdout, /Usage: node screenshot\.mjs <url>/);
});

test("every preset is a clean style system: white or black page, neutral greys, passes contrast; scaffold ships the hover and reveal libraries", () => {
  const presets = ["warm-craft", "swiss-saas", "editorial", "clinical", "minimal", "bold-retail", "dark-performance"];
  // A neutral grey has R, G and B within a few points of each other: no cream, beige or slate tint.
  const neutral = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.max(r, g, b) - Math.min(r, g, b) <= 6; };
  for (const preset of presets) {
    const d = tmpDir(`nomsmin-preset-${preset}-`);
    try {
      const init = runNode(bpScript, ["init", d, "--name", "Demo", "--type", "content", "--preset", preset]);
      assert.equal(init.status, 0, init.stderr || init.stdout);
      const bp = JSON.parse(fs.readFileSync(path.join(d, "docs", "nomsmin", "blueprint.json"), "utf8"));
      for (const theme of ["colors", "dark"]) {
        const p = bp.brand[theme];
        for (const k of ["background", "surface", "surface2", "border"]) assert.ok(neutral(p[k]), `${preset} ${theme}.${k} ${p[k]} is not a neutral grey`);
      }
      assert.equal(bp.brand.colors.background, "#ffffff", `${preset}: light page is white`);
      assert.ok(parseInt(bp.brand.dark.background.slice(1, 3), 16) <= 0x0b, `${preset}: dark page is black`);
      const v = runNode(bpScript, ["validate", d]);
      assert.equal(v.status, 0, `${preset}: ${v.stdout}`);
      if (preset === "dark-performance") {
        assert.equal(bp.brand.mode, "dark");
        assert.equal(runNode(bpScript, ["scaffold", d]).status, 0);
        const css = fs.readFileSync(path.join(d, "src", "styles", "motion.css"), "utf8");
        for (const cls of [".roll", ".chip-arrow", ".fill", ".link-grow", ".zoom", ".row-hover"]) assert.ok(css.includes(cls), `motion.css has ${cls}`);
        for (const fx of ["scale", "slide", "tilt", "zoom", "colour"]) assert.ok(css.includes(`data-effect=\"${fx}\"`), `motion.css has the ${fx} reveal`);
        const reveal = fs.readFileSync(path.join(d, "src", "components", "motion", "reveal.tsx"), "utf8");
        assert.match(reveal, /data-effect=\{effect\}/);
        const page = fs.readFileSync(path.join(d, "src", "app", "page.tsx"), "utf8");
        assert.match(page, /className="roll"/);
        assert.doesNotMatch(page, /border-b border-border/);
      }
    } finally {
      fs.rmSync(d, { recursive: true, force: true });
    }
  }
});

test("installer skips companion skills that are already installed and stops asking when all are there", () => {
  const home = tmpDir("nomsmin-companions-");
  const skill = (dir, name) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "SKILL.md"), `---\nname: ${name}\ndescription: test\n---\n`); };
  try {
    fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
    const run = (...extra) => spawnSync(process.execPath, [path.join(root, "install.mjs"), "--dry-run", ...extra], { encoding: "utf8", cwd: root, env: { ...process.env, HOME: home, USERPROFILE: home, NO_COLOR: "1" } });
    skill(path.join(home, ".claude", "skills", "impeccable"), "impeccable");
    skill(path.join(home, ".agents", "skills", "ponytail"), "ponytail");
    let out = run().stdout;
    assert.doesNotMatch(out, /npx -y impeccable install/, "installed Impeccable is not offered again");
    assert.match(out, /emilkowalski\/skills/, "missing Emil Kowalski skills are still offered");
    skill(path.join(home, ".agents", "skills", "emil-design-eng"), "emil-design-eng");
    skill(path.join(home, ".agents", "skills", "nested", "reverse-engineer-anything"), "reverse-engineer-anything");
    skill(path.join(home, ".agents", "skills", "graphify"), "graphify"); // ticked by default when uv is on the machine
    out = run().stdout;
    assert.match(out, /Companion skills already installed/);
    assert.doesNotMatch(out, /npx -y skills add/);
    assert.doesNotMatch(run("--with-companions").stdout, /would run/);
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

const stylesScript = path.join(root, "skills", "nomsmin", "scripts", "styles.mjs");
const runStyles = (args, home) => spawnSync(process.execPath, [stylesScript, ...args], { encoding: "utf8", cwd: root, env: { ...process.env, NOMSMIN_HOME: home } });

test("style library validates, and styles never carry colour codes", () => {
  const home = tmpDir("nomsmin-home-");
  try {
    const ok = runStyles(["validate"], home);
    assert.equal(ok.status, 0, ok.stderr || ok.stdout);
    const bad = JSON.parse(fs.readFileSync(path.join(root, "skills", "nomsmin", "styles", "style-001.json"), "utf8"));
    bad.color_pattern.accent_use = ["#ff0000 buttons"];
    const f = path.join(home, "bad.json");
    fs.writeFileSync(f, JSON.stringify(bad));
    const r = runStyles(["validate", f], home);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /never colour codes/);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test("design dice: same seed gives the same pick, history avoids repeats, the roll is saved to the project", () => {
  const home = tmpDir("nomsmin-home-");
  const project = tmpDir("nomsmin-proj-");
  try {
    const pickJson = (extra) => { const r = runStyles(["pick", "--tags", "gym,fitness", "--json", ...extra], home); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
    const a = pickJson(["--seed", "same", "--no-history"]), b = pickJson(["--seed", "same", "--no-history"]);
    assert.deepEqual(a.styles, b.styles);
    assert.equal(a.styles.length, 3);
    assert.ok(a.picked.every((p) => p.overlap > 0), "gym tags should pick gym styles");
    const trios = [];
    for (let i = 0; i < 4; i++) trios.push(pickJson(["--seed", `run-${i}`]).styles.slice().sort().join(","));
    for (let i = 1; i < trios.length; i++) assert.notEqual(trios[i], trios[i - 1], "back-to-back rolls should differ");
    assert.ok(fs.existsSync(path.join(home, "style-history.json")));
    const r = runStyles(["pick", "--tags", "gym", "--seed", "p", "--project", project], home);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Section ingredients to invent from/);
    const mix = JSON.parse(fs.readFileSync(path.join(project, "docs", "nomsmin", "design-mix.json"), "utf8"));
    assert.equal(mix.styles.length, 3);
    assert.equal(mix.seed, "p");
  } finally { fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(project, { recursive: true, force: true }); }
});

test("style feedback shows what it shares, strips personal details and sends nothing", () => {
  const home = tmpDir("nomsmin-home-");
  const project = tmpDir("nomsmin-secret-shop-");
  try {
    runStyles(["pick", "--tags", "gym", "--seed", "f", "--project", project, "--no-history"], home);
    const r = runStyles(["feedback", project, "--rating", "2", "--comment", "Hero felt flat, mail me at owner@shop.example or https://shop.example", "--json"], home);
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(out.payload.rating, 2);
    assert.equal(out.payload.styles.length, 3);
    assert.ok(out.url.startsWith("https://github.com/nomsmin/nomsmin/issues/new?labels=style-feedback"));
    const text = decodeURIComponent(out.url);
    assert.ok(!text.includes("owner@shop.example") && !text.includes("https://shop.example"), "email and links are removed");
    assert.ok(!text.includes(path.basename(project)), "the project folder name is never shared");
  } finally { fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(project, { recursive: true, force: true }); }
});

test("save keeps an approved design in the user's own library, and pick can use it", () => {
  const home = tmpDir("nomsmin-home-");
  const project = tmpDir("nomsmin-proj-");
  try {
    const s = JSON.parse(fs.readFileSync(path.join(root, "skills", "nomsmin", "styles", "style-006.json"), "utf8"));
    Object.assign(s, { id: "draft", name: "My Corner Gym", tags: ["corner-gym", "gym", "local", "dark", "bold", "community"] });
    fs.mkdirSync(path.join(project, "docs", "nomsmin"), { recursive: true });
    fs.writeFileSync(path.join(project, "docs", "nomsmin", "style.json"), JSON.stringify(s));
    const r = runStyles(["save", project], home);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.ok(fs.existsSync(path.join(home, "styles", "local-my-corner-gym.json")));
    const list = runStyles(["list", "--tag", "corner-gym"], home);
    assert.match(list.stdout, /local-my-corner-gym/);
  } finally { fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(project, { recursive: true, force: true }); }
});

test("blueprint shows design directions in the Brand tab and keeps them on rewrite", () => {
  const html = fs.readFileSync(path.join(root, "docs", "demo", "index.html"), "utf8");
  assert.match(html, /Design directions/);
  assert.match(html, /Packed by hand/);
  const bp = JSON.parse(fs.readFileSync(exampleBp, "utf8"));
  assert.equal(bp.design.directions.length, 3);
  assert.ok(bp.design.directions.some((d) => d.name === bp.design.chosen));
});

test("readiness: the scanner finds speed, scale, database, code and test gaps, and scores six checks", () => {
  const dir = tmpDir("nomsmin-ready-");
  const w = (rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
  try {
    w("package.json", JSON.stringify({ dependencies: { next: "15.0.0", "drizzle-orm": "1", pg: "8" }, devDependencies: { vitest: "1" } }));
    w("tsconfig.json", JSON.stringify({ compilerOptions: { strict: false } }));
    w("src/db/schema.ts", 'export const orders = pgTable("orders", {\n  id: uuid("id").primaryKey(),\n  customerId: uuid("customer_id").references(() => customers.id),\n  productId: uuid("product_id").references(() => products.id),\n}, (t) => [index("p").on(t.productId)]);\n');
    w("src/db/index.ts", 'import { Pool } from "pg";\nexport const pool = new Pool({ connectionString: process.env.DATABASE_URL });\n');
    w("src/app/api/up/route.ts", 'import fs from "node:fs";\nexport async function POST() {\n  const rows = await prisma.user.findMany({ where: { a: 1 } });\n  fs.writeFileSync("/tmp/x", "y");\n  const r = await fetch("https://api.example.com/x");\n  return Response.json(rows);\n}\n');
    w("src/app/shop/page.tsx", '"use client";\nexport default function P() { return <img src="/a.png" />; }\n');
    const r = runNode(scanScript, [dir]);
    assert.equal(r.status, 0, r.stderr);
    const { readiness } = JSON.parse(r.stdout);
    const ids = new Set(readiness.findings.map((f) => f.id));
    for (const id of ["pool-not-sized", "no-query-timeout", "fk-without-index", "unbounded-list-query", "fetch-without-timeout", "local-disk-writes", "client-pages", "raw-img-tags", "ts-not-strict", "no-test-files", "no-ci"]) assert.ok(ids.has(id), `missing ${id}`);
    const fk = readiness.findings.find((f) => f.id === "fk-without-index");
    assert.ok(fk.files.some((f) => /customer_id/.test(f)) && !fk.files.some((f) => /product_id/.test(f)), "only the unindexed foreign key is flagged");
    assert.equal(readiness.areas.length, 6);
    assert.equal(readiness.areas.find((a) => a.id === "scalability").light === "green", false, "a high finding keeps the area off green");
    assert.ok(readiness.score < 100);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("launch evidence: ingest-perf, feature tests and gate --launch; roadmap ticks itself; load test refuses other people's sites", () => {
  const dir = tmpDir("nomsmin-launch-");
  try {
    assert.equal(runNode(bpScript, ["init", dir, "--name", "Test Gym", "--type", "booking", "--level", "basic"]).status, 0);
    const docs = path.join(dir, "docs", "nomsmin");
    assert.ok(fs.existsSync(path.join(docs, "roadmap.md")), "init writes the roadmap");
    assert.match(fs.readFileSync(path.join(docs, "blueprint.html"), "utf8"), /data-view="roadmap"/);

    let gate = runNode(bpScript, ["gate", dir, "--launch"]);
    assert.equal(gate.status, 2);
    assert.match(gate.stdout, /no Lighthouse results/);
    assert.match(gate.stdout, /no load test result/);
    assert.match(gate.stdout, /no feature test results/);

    const lh = path.join(dir, "lh.json");
    fs.writeFileSync(lh, JSON.stringify({ requestedUrl: "http://localhost:3000/", finalDisplayedUrl: "http://localhost:3000/", categories: { performance: { score: 0.7 } }, audits: { "largest-contentful-paint": { numericValue: 3100 }, "cumulative-layout-shift": { numericValue: 0.02 }, "total-blocking-time": { numericValue: 90 }, "resource-summary": { details: { items: [{ resourceType: "script", transferSize: 100000 }] } } } }));
    assert.equal(runNode(bpScript, ["ingest-perf", dir, lh, "--page", "home"]).status, 0);
    const load = path.join(dir, "load.json");
    fs.writeFileSync(load, JSON.stringify({ tool: "nomsmin-load-test", url: "http://localhost:3000/api/health", concurrency: 25, duration_s: 30, requests: 9000, rps: 300, p50_ms: 20, p95_ms: 80, p99_ms: 120, error_rate: 0 }));
    assert.equal(runNode(bpScript, ["ingest-perf", dir, load]).status, 0);

    const features = runNode(bpScript, ["scaffold-tests", dir, "--kind", "features"]).stdout;
    assert.match(features, /\[feature\.page\.home\]/);
    const rep = path.join(dir, "vt.json");
    fs.writeFileSync(rep, JSON.stringify({ testResults: [{ name: path.join(dir, "f.test.ts"), assertionResults: [{ title: "[feature.page.home] Home opens", status: "passed" }, { title: "[feature.integration.rollback] a failed action leaves no half rows", status: "passed" }] }] }));
    const ing = runNode(bpScript, ["ingest-results", dir, rep]);
    assert.match(ing.stdout, /feature test result/);
    assert.ok(fs.existsSync(path.join(docs, "test-results.json")) && !fs.existsSync(path.join(docs, "security-results.json")), "feature results stay out of the security results");

    gate = runNode(bpScript, ["gate", dir, "--launch"]);
    assert.equal(gate.status, 2);
    assert.match(gate.stdout, /Largest Contentful Paint is 3100ms/);
    const perf = JSON.parse(fs.readFileSync(path.join(docs, "perf-results.json"), "utf8"));
    perf.waivers.push({ metric: "lcp_ms", page: "home", reason: "Hero video the owner wants", accepted_by: "owner" });
    fs.writeFileSync(path.join(docs, "perf-results.json"), JSON.stringify(perf));
    gate = runNode(bpScript, ["gate", dir, "--launch"]);
    assert.equal(gate.status, 0, gate.stdout);

    const ready = runNode(bpScript, ["readiness", dir]);
    assert.equal(ready.status, 0, ready.stderr);
    assert.ok(JSON.parse(fs.readFileSync(path.join(docs, "readiness.json"), "utf8")).areas.length === 6);

    const bpFile = path.join(docs, "blueprint.json");
    const bp = JSON.parse(fs.readFileSync(bpFile, "utf8"));
    bp.roadmap = { goal: "20 class bookings a month", steps: { "own.domain": "done", "launch.local": "skip" } };
    fs.writeFileSync(bpFile, JSON.stringify(bp));
    assert.equal(runNode(bpScript, ["roadmap", dir]).status, 0);
    const md = fs.readFileSync(path.join(docs, "roadmap.md"), "utf8");
    assert.match(md, /\*\*Goal:\*\* 20 class bookings a month/);
    assert.match(md, /\| \[x\] \| \*\*Buy the domain in your own name/);
    assert.match(md, /\| \[-\] \| \*\*Google Business Profile/);
    assert.match(md, /\| \[x\] \| \*\*Load test on staging/);
    assert.match(md, /\| \[x\] \| \*\*Fast on a cheap phone/, "a budget the owner waived counts as handled");
    assert.match(md, /\| \[x\] \| \*\*Feature tests pass/);

    const lt = runNode(path.join(root, "skills", "nomsmin", "scripts", "load-test.mjs"), ["https://example.com/", "--duration", "1"]);
    assert.equal(lt.status, 1);
    assert.match(lt.stderr, /--i-own-this/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

const drScript = path.join(root, "skills", "nomsmin", "scripts", "design-review.mjs");

test("design review: board, notes, answers, approval gate, team and handoff", () => {
  const dir = tmpDir("nomsmin-dr-");
  try {
    const docs = path.join(dir, "docs", "nomsmin");
    assert.equal(runNode(drScript, ["board", dir]).status, 1, "no mockups yet");
    fs.mkdirSync(path.join(docs, "mockups", "v1"), { recursive: true });
    fs.writeFileSync(path.join(docs, "mockups", "v1", "home.html"), "<!doctype html><html><head><title>x</title></head><body><h1>Hi</h1><script>/* </script> test */</script></body></html>");
    fs.copyFileSync(exampleBp, path.join(docs, "blueprint.json"));
    const b = runNode(drScript, ["board", dir]);
    assert.equal(b.status, 0, b.stderr);
    const html = fs.readFileSync(path.join(docs, "design-review.html"), "utf8");
    assert.ok(!html.includes("</script> test"), "mockup HTML is escaped inside the page's data");
    assert.match(html, /Add notes/);

    const exp = path.join(dir, "notes.json");
    fs.writeFileSync(exp, JSON.stringify({ round: "v1", approved: false, notes: [
      { page: "home", view: "desktop", x: 0.5, y: 120, unit: "px", target: { tag: "h1", text: "Hi", selector: "h1" }, text: "Bigger headline" },
      { page: "home", view: "phone", text: "Too much space" }, { page: "home", text: "  " } ] }));
    assert.match(runNode(drScript, ["import", dir, exp]).stdout, /Added 2 notes/);
    assert.match(runNode(drScript, ["import", dir, exp]).stdout, /Added 0 notes/, "importing twice adds nothing");
    assert.match(runNode(drScript, ["note", dir, "--page", "home", "--text", "Use our real prices"]).stdout, /n3/);
    const ap = runNode(drScript, ["approve", dir]);
    assert.equal(ap.status, 1); assert.match(ap.stderr, /3 notes are still open/);
    assert.equal(runNode(drScript, ["answer", dir, "n2", "--status", "kept"]).status, 1, "kept needs a reason");
    for (const [id, st] of [["n1", "fixed"], ["n2", "kept"], ["n3", "fixed"]]) assert.equal(runNode(drScript, ["answer", dir, id, "--status", st, "--reply", "Done in v2"]).status, 0);
    fs.mkdirSync(path.join(docs, "mockups", "v2"));
    fs.copyFileSync(path.join(docs, "mockups", "v1", "home.html"), path.join(docs, "mockups", "v2", "home.html"));
    assert.equal(runNode(drScript, ["board", dir]).status, 0);
    assert.match(fs.readFileSync(path.join(docs, "design-review.html"), "utf8"), /"earlier":\[\{/, "v2 page carries the v1 answers");
    assert.equal(runNode(drScript, ["handoff", dir, "--to", "build"]).status, 1, "no handoff to build before approval");
    assert.equal(runNode(drScript, ["approve", dir]).status, 0);
    const bp = JSON.parse(fs.readFileSync(path.join(docs, "blueprint.json"), "utf8"));
    assert.equal(bp.design.review.approved.round, "v2");
    assert.equal(runNode(bpScript, ["validate", path.join(docs, "blueprint.json")]).status, 0);

    assert.match(runNode(drScript, ["team", dir, "--design", "gemini-cli", "--build", "claude-code"]).stdout, /design: Gemini CLI/);
    const h = runNode(drScript, ["handoff", dir, "--to", "build"]);
    assert.equal(h.status, 0, h.stderr);
    assert.match(h.stdout, /open Claude Code .*\/nomsmin continue/);
    const md = fs.readFileSync(path.join(docs, "handoff.md"), "utf8");
    assert.match(md, /\*\*From:\*\* Gemini CLI/); assert.match(md, /mockups\/v2/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("design review in Figma: pull open comments, reply to answered ones, never print the token", async () => {
  const http = await import("node:http");
  const { spawn } = await import("node:child_process");
  const posted = [];
  const srv = http.createServer((req, res) => {
    let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
      const send = (o, code = 200) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
      if (req.headers["x-figma-token"] !== "secret-tok") return send({ err: "no" }, 403);
      const u = new URL(req.url, "http://x");
      if (u.pathname === "/v1/me") return send({ id: "me", handle: "agent" });
      if (u.pathname === "/v1/files/KEY1234567890") return send({ document: { children: [{ id: "0:1", name: "v1", children: [{ id: "1:2", name: "Home (desktop)" }] }] } });
      if (u.pathname.endsWith("/comments") && req.method === "GET") return send({ comments: [
        { id: "c1", message: "Hero too small", client_meta: { node_id: "1:2" }, user: { id: "u" } },
        { id: "c2", message: "done already", resolved_at: "2026-01-01", user: { id: "u" } },
        { id: "c3", message: "agent reply", user: { id: "me" } }] });
      if (u.pathname.endsWith("/comments") && req.method === "POST") { posted.push(JSON.parse(body)); return send({ id: "r1" }); }
      send({}, 404);
    });
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const env = { ...process.env, FIGMA_API: `http://127.0.0.1:${srv.address().port}`, FIGMA_TOKEN: "secret-tok" };
  const run = (args, e = env) => new Promise((resolve) => {
    const p = spawn(process.execPath, [drScript, ...args], { env: e });
    let out = ""; p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (out += d));
    p.on("close", (status) => resolve({ status, out }));
  });
  const dir = tmpDir("nomsmin-drf-");
  try {
    assert.equal((await run(["figma", "pull", dir])).status, 1, "no file linked");
    assert.equal((await run(["figma", "link", dir, "--file", "https://www.figma.com/design/KEY1234567890/App?node-id=1-2"])).status, 0);
    const bad = await run(["figma", "check", dir], { ...env, FIGMA_TOKEN: "wrong" });
    assert.equal(bad.status, 1); assert.match(bad.out, /expired|scope/);
    const pull = await run(["figma", "pull", dir]);
    assert.equal(pull.status, 0, pull.out);
    assert.match(pull.out, /Pulled 1 new comment/);
    assert.match(pull.out, /n1 \[v1\] Home \(desktop\)/);
    assert.match((await run(["figma", "pull", dir])).out, /Pulled 0 new/);
    assert.equal((await run(["answer", dir, "n1", "--status", "fixed", "--reply", "Fixed in v2: bigger hero"])).status, 0);
    const rep = await run(["figma", "reply", dir]);
    assert.equal(rep.status, 0, rep.out);
    assert.deepEqual(posted, [{ message: "Fixed in v2: bigger hero", comment_id: "c1" }]);
    await run(["figma", "reply", dir]);
    assert.equal(posted.length, 1, "each comment is answered once");
    const saved = fs.readFileSync(path.join(dir, "docs", "nomsmin", "design-feedback.json"), "utf8");
    assert.ok(!saved.includes("secret-tok") && !pull.out.includes("secret-tok") && !rep.out.includes("secret-tok"), "the token is never written or printed");
  } finally {
    srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("design dice learn from the owner's pick and rating, on this computer only", () => {
  const home = tmpDir("nomsmin-home-");
  const project = tmpDir("nomsmin-proj-");
  try {
    assert.equal(runStyles(["pick", "--tags", "restaurant,cafe", "--seed", "l1", "--project", project], home).status, 0);
    const mix = JSON.parse(fs.readFileSync(path.join(project, "docs", "nomsmin", "design-mix.json"), "utf8"));
    const chose = runStyles(["chose", project, "--letter", "A"], home);
    assert.equal(chose.status, 0, chose.stderr);
    assert.equal(runStyles(["chose", project, "--letter", "B"], home).status, 1, "a mix counts once");
    assert.equal(runStyles(["rate", project, "--rating", "5"], home).status, 0);
    const learned = JSON.parse(fs.readFileSync(path.join(home, "style-learning.json"), "utf8"));
    assert.equal(learned.styles[mix.letters.A].chosen, 1);
    assert.deepEqual(learned.styles[mix.letters.A].ratings, [5]);
    assert.ok(learned.tags.restaurant[mix.letters.A] > 0);
    assert.match(runStyles(["learned"], home).stdout, /chosen 1\/1/);
    assert.match(runStyles(["coverage"], home).stdout, /active styles/);
  } finally { fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(project, { recursive: true, force: true }); }
});

test("styles new drafts a file that validate refuses until the TODOs are filled", () => {
  const home = tmpDir("nomsmin-home-");
  const out = tmpDir("nomsmin-styles-");
  try {
    const r = runStyles(["new", "https://example.com/", "--name", "Draft", "--tags", "a1,b1,c1,d1,e1,f1", "--out", out], home);
    assert.equal(r.status, 0, r.stderr);
    const f = fs.readdirSync(out).find((x) => /^style-\d+\.json$/.test(x));
    const v = runStyles(["validate", path.join(out, f)], home);
    assert.equal(v.status, 1);
    assert.match(v.stderr, /TODO/);
  } finally { fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true }); }
});

test("AI box: tools come only from staff actions marked ai, never-allowed areas fail validate", () => {
  const dir = tmpDir("nomsmin-ai-");
  try {
    const docs = path.join(dir, "docs", "nomsmin");
    fs.mkdirSync(docs, { recursive: true });
    const bp = JSON.parse(fs.readFileSync(exampleBp, "utf8"));
    fs.writeFileSync(path.join(docs, "blueprint.json"), JSON.stringify(bp));
    const r = runNode(bpScript, ["ai-tools", dir]);
    assert.equal(r.status, 0, r.stderr);
    const m = JSON.parse(fs.readFileSync(path.join(docs, "ai-tools.json"), "utf8"));
    assert.ok(m.tools.length >= 5);
    assert.ok(m.tools.every((t) => t.permissions.length > 0));
    assert.equal(m.tools.find((t) => t.action === "action.stock.adjust").confirm, "typed");
    assert.equal(m.tools.find((t) => t.action === "action.search.global").confirm, "none");
    assert.match(runNode(bpScript, ["scaffold-tests", dir, "--kind", "ai"]).stdout, /\[feature\.ai\.prompt-injection\]/);
    assert.match(runNode(bpScript, ["scaffold-tests", dir, "--kind", "integration"]).stdout, /TEST_DATABASE_URL/);
    bp.nodes.find((n) => n.id === "action.order.refund").ai = true;
    bp.nodes.find((n) => n.id === "action.staff.set-permissions").ai = true;
    fs.writeFileSync(path.join(docs, "blueprint.json"), JSON.stringify(bp));
    const v = runNode(bpScript, ["validate", dir]);
    assert.notEqual(v.status, 0);
    assert.match(v.stdout + v.stderr, /action\.order\.refund: the AI box may never touch/);
    assert.match(v.stdout + v.stderr, /action\.staff\.set-permissions: the AI box may never touch/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("scanner flags in-memory state, missing circuit breakers, no auto rollback and no integration tests", () => {
  const dir = tmpDir("nomsmin-scan-");
  try {
    fs.mkdirSync(path.join(dir, "app", "api", "x"), { recursive: true });
    fs.mkdirSync(path.join(dir, ".github", "workflows"), { recursive: true });
    fs.mkdirSync(path.join(dir, "prisma"), { recursive: true });
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ dependencies: { next: "15", "@prisma/client": "5", vitest: "1" }, scripts: { test: "vitest" } }));
    fs.writeFileSync(path.join(dir, "prisma", "schema.prisma"), 'datasource db {\n provider = "postgresql"\n}\n');
    fs.writeFileSync(path.join(dir, "app", "api", "x", "route.ts"), 'const rateLimits = new Map();\nexport async function POST() { await fetch("https://api.example.com", { signal: AbortSignal.timeout(5000) }); }\n');
    fs.writeFileSync(path.join(dir, ".github", "workflows", "ci.yml"), "on: push\n");
    fs.writeFileSync(path.join(dir, "a.test.ts"), 'test("a", () => {});\n');
    const out = runNode(scanScript, [dir]).stdout;
    for (const id of ["in-memory-state", "no-circuit-breaker", "no-auto-rollback", "no-integration-tests"]) assert.match(out, new RegExp(`"${id}"`), id);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
