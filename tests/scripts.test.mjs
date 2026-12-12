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
const exampleBp = path.join(root, "skills", "nomsmin", "assets", "blueprint-example.json");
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

test("blueprint theme-css emits light/dark tokens, Tailwind v4 bridge, type scale and reduced motion", () => {
  const dir = tmpDir("nomsmin-css-");
  try {
    const outFile = path.join(dir, "theme.css");
    const r = runNode(bpScript, ["theme-css", exampleBp, "--out", outFile]);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const css = fs.readFileSync(outFile, "utf8");
    assert.match(css, /--bg: #faf7f2;/);
    assert.match(css, /\[data-theme="dark"\]/);
    assert.match(css, /@theme inline/);
    for (const role of ["h1", "h2", "h3", "body1", "body2", "paragraph", "caption"]) {
      assert.match(css, new RegExp(`\\.type-${role}\\b`), `missing .type-${role}`);
      assert.match(css, new RegExp(`--type-${role}-size:`), `missing --type-${role}-size`);
    }
    assert.match(css, /prefers-reduced-motion: reduce/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("blueprint render includes interactive Brand tab and markdown type scale", () => {
  const dir = tmpDir("nomsmin-render-");
  try {
    const r = runNode(bpScript, ["render", exampleBp, "--out", dir]);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const html = fs.readFileSync(path.join(dir, "blueprint.html"), "utf8");
    const md = fs.readFileSync(path.join(dir, "blueprint.md"), "utf8");
    assert.match(html, /data-view="brand"/);
    assert.match(html, /Brand &amp; Design System/);
    assert.match(html, /Medium heading/);
    assert.match(html, /Small heading/);
    assert.match(html, /Body 1/);
    assert.match(html, /Body 2/);
    assert.match(html, /Paragraph/);
    assert.match(md, /### Type scale/);
    assert.match(md, /### Contrast/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("blueprint check --update preserves brand, ignores commented permissions, and flags unplanned API routes", () => {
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
      updated: "2026-12-12",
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
        { id: "action.refund", type: "action", label: "Refund", area: "admin", file: "src/modules/orders/actions.ts", phase: 5, status: "planned", about: "Refund." },
        { id: "perm.orders", type: "permission", label: "orders:refund", area: "system", phase: 2, status: "planned", about: "Refund perm." },
      ],
      links: [
        ["page.admin", "requires", "perm.orders"],
        ["action.refund", "requires", "perm.orders"],
      ],
    };
    const bpPath = path.join(docsDir, "blueprint.json");
    fs.writeFileSync(bpPath, JSON.stringify(bp, null, 2));

    // Create home page + admin page + an action file where permission ONLY appears in a comment + an unplanned API route
    fs.writeFileSync(path.join(dir, "src", "app", "page.tsx"), "export default function Home() { return null; }\n");
    fs.writeFileSync(path.join(dir, "src", "app", "admin", "page.tsx"), "export default function Admin() { return null; }\n");
    fs.writeFileSync(path.join(dir, "src", "app", "api", "secret", "route.ts"), "export async function POST() { return new Response('ok'); }\n");
    fs.writeFileSync(path.join(dir, "src", "modules", "orders", "actions.ts"), "// TODO: check orders:refund later\nexport async function refund() {}\n");

    const r = runNode(bpScript, ["check", dir, "--update"]);
    // Exits 2 because action.refund has no real permission check in code
    assert.equal(r.status, 2);
    assert.match(r.stdout, /orders:refund/);
    assert.match(r.stdout, /src\/app\/api\/secret\/route\.ts/);

    // Verify brand survived writeBlueprint() intact AND Home/Admin were updated to built
    const after = JSON.parse(fs.readFileSync(bpPath, "utf8"));
    assert.equal(after.brand?.name, "TestShop");
    assert.equal(after.brand?.colors?.primary, "#1d4ed8");
    assert.equal(after.nodes.find((n) => n.id === "page.home").status, "built");
    assert.equal(after.nodes.find((n) => n.id === "action.refund").status, "planned");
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
