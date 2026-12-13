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
const exampleDir = path.join(root, "examples", "rupa-silver");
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
    assert.match(css, /--bg: #faf7f2;/);
    assert.match(css, /\[data-theme="dark"\]/);
    assert.match(css, /@theme inline/);
    assert.match(css, /--type-h1-size: clamp\(/);
    for (const role of ["h1", "h2", "h3", "body1", "body2", "paragraph", "caption"]) {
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
    const incAdd = runNode(bpScript, ["incident", "add", dir, "--node", "action.order.place", "--who", "Customer Rahim", "--what", "clicked Place Order", "--cause", "bKash timeout", "--severity", "high"]);
    assert.equal(incAdd.status, 0, incAdd.stderr || incAdd.stdout);
    assert.match(incAdd.stdout, /Customer Rahim clicked Place Order/);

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
  assert.ok(readme.includes(`version-${ver}-`), "README badge version mismatch");
  assert.ok(changelog.includes(`## ${ver}`), "CHANGELOG missing version entry");
});
