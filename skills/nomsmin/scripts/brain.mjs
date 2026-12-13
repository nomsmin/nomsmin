// Nomsmin Coding Brain, Scaffolder, Proof Engine & Plain-Language Maintenance Console.
// Imported by blueprint.mjs. Node 18+, zero dependencies.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { scanRawColors } from "./check-tokens.mjs";

const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
const readText = (p) => { try { return fs.readFileSync(p, "utf8"); } catch { return null; } };
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };

const PHASE_REFS = {
  0: { refs: ["architecture.md", "blueprint.md", "brand-theme.md", "packs.md", "risk-flags.md"], companions: ["graphify (existing code)", "egm (blueprint review)"] },
  1: { refs: ["architecture.md", "build-phases.md", "brand-theme.md", "forms-errors-media.md", "deployment-ops.md", "security.md"], companions: ["ponytail (minimal setup)"] },
  2: { refs: ["roles-permissions.md", "security.md"], companions: ["ponytail", "security-review (if installed)"] },
  3: { refs: ["admin-panel.md", "ui-patterns.md", "brand-theme.md", "forms-errors-media.md", "maintenance-console.md"], companions: ["impeccable (design direction)", "emil-kowalski (motion)", "ponytail"] },
  4: { refs: ["products-orders.md", "forms-errors-media.md", "performance.md"], companions: ["ponytail", "graphify (impact queries)"] },
  5: { refs: ["payments-events.md", "deployment-ops.md", "risk-flags.md"], companions: ["ponytail", "graphify"] },
  6: { refs: ["content.md", "ui-patterns.md", "brand-theme.md", "forms-errors-media.md"], companions: ["impeccable", "emil-kowalski", "stageshow (marketing shots)"] },
  7: { refs: ["customer-side.md", "brand-theme.md", "performance.md", "ui-patterns.md"], companions: ["impeccable", "emil-kowalski (break-ui, mobile-native)"] },
  8: { refs: ["launch-check.md", "attack-tests.md", "security.md", "performance.md", "deployment-ops.md", "maintenance-console.md"], companions: ["ponytail-review", "browser-qa / verification-loop (if installed)"] },
  9: { refs: ["addons.md"], companions: ["ponytail", "impeccable", "emil-kowalski"] },
};

// ---------- AST-like static code checks (zero dependencies) ----------
export function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:\\])\/\/.*$/gm, "$1");
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Verify permission appears inside an executable guard call, not just a bare string or comment.
export function hasExecutablePermissionCheck(code, perm, symbol) {
  const esc = escapeRegExp(perm);
  // Matches requirePermission(..., "perm"), .permission("perm"), hasPermission(..., "perm"), checkPermission("perm"), can(..., "perm"), assertPermission("perm")
  const guardRe = new RegExp(`(?:requirePermission|checkPermission|assertPermission|hasPermission|\\.permission|guardPermission|authorize|can)\\s*\\([^\\n;{}]*["'\`]${esc}["'\`]`);
  if (!symbol) {
    return guardRe.test(code) || new RegExp(`["'\`]${esc}["'\`]`).test(code);
  }
  // If symbol is provided, extract a reasonable slice starting at its declaration so sibling functions can't mask a missing check
  const symRe = new RegExp(`(?:export\\s+)?(?:async\\s+)?(?:function\\s+${escapeRegExp(symbol)}\\b|(?:const|let|var)\\s+${escapeRegExp(symbol)}\\s*=)`);
  const m = symRe.exec(code);
  if (!m) return false;
  const slice = code.slice(m.index, m.index + 3500);
  return guardRe.test(slice);
}

export function isGuardCallPresent(code, perm) {
  const esc = escapeRegExp(perm);
  return new RegExp(`(?:requirePermission|checkPermission|assertPermission|hasPermission|\\.permission|guardPermission|authorize|can)\\s*\\([^\\n;{}]*["'\`]${esc}["'\`]`).test(code);
}

export function detectThinPageViolations(projectDir) {
  const violations = [];
  const roots = ["src/app", "app"].map((r) => path.join(projectDir, r)).filter(exists);
  const directDbImport = /import\s+[^;]*from\s+["'](?:@\/lib\/db|@\/db|\.\.?\/.*\/db|@prisma\/client|drizzle-orm\/node-postgres|pg)["']/;
  const walk = (dir, inApi) => {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (["node_modules", ".next"].includes(e.name)) continue;
        walk(full, inApi || e.name === "api");
      } else if (!inApi && /^page\.(tsx|jsx|ts|js)$/.test(e.name)) {
        const text = readText(full);
        if (!text) continue;
        const code = stripComments(text);
        if (directDbImport.test(code)) {
          violations.push(path.relative(projectDir, full).split(path.sep).join("/"));
        }
      }
    }
  };
  roots.forEach((r) => walk(r, false));
  return violations;
}

// ---------- 1. Coding Brain: impact (blast-radius analyzer) ----------
export function renderImpact(bp, nodeId, incidents = []) {
  const target = bp.byId.get(nodeId);
  if (!target) {
    const hints = bp.nodes.filter((n) => n.id.includes(nodeId) || n.label.toLowerCase().includes(nodeId.toLowerCase())).slice(0, 8);
    return {
      ok: false,
      text: `Node "${nodeId}" not found in blueprint.${hints.length ? `\nDid you mean:\n${hints.map((h) => `  - ${h.id} (${h.label})`).join("\n")}` : ""}`,
    };
  }
  const walk = (start, dir) => {
    const visited = new Set([start]);
    const order = [];
    const queue = [{ id: start, depth: 0 }];
    while (queue.length) {
      const { id, depth } = queue.shift();
      const edges = (dir === "up" ? bp.inn.get(id) : bp.out.get(id)) || [];
      for (const l of edges) {
        const nextId = dir === "up" ? l.from : l.to;
        if (!visited.has(nextId)) {
          visited.add(nextId);
          const node = bp.byId.get(nextId);
          if (node) {
            order.push({ node, linkType: l.type, depth: depth + 1 });
            queue.push({ id: nextId, depth: depth + 1 });
          }
        }
      }
    }
    return order;
  };
  const upstream = walk(nodeId, "up");
  const downstream = walk(nodeId, "down");
  const allAffected = [target, ...upstream.map((x) => x.node), ...downstream.map((x) => x.node)];
  const files = [...new Set(allAffected.map((n) => n.file).filter(Boolean))];
  const perms = [...new Set(allAffected.filter((n) => n.type === "permission").map((n) => n.label))];
  const tables = [...new Set(allAffected.filter((n) => n.type === "table").map((n) => n.label))];
  const tests = [];
  for (const n of allAffected) {
    if (n.type === "action" && n.access === "staff") tests.push(`authz.${n.id}`);
    if (n.type === "action" && n.access === "system") tests.push(`verify.${n.id}`);
    if (n.type === "table") tests.push(`idor.${n.id}`);
  }
  const relatedIncidents = incidents.filter((inc) => inc.node === nodeId || allAffected.some((a) => a.id === inc.node));

  const L = [
    `# Impact analysis: ${target.label} (\`${target.id}\`)`,
    "",
    `- **Type:** ${target.type} · **Area:** ${target.area} · **Phase:** ${target.phase ?? "?"} · **Status:** ${target.status}`,
    ...(target.file ? [`- **File:** \`${target.file}\`${target.symbol ? ` · symbol \`${target.symbol}\`` : ""}`] : []),
    ...(target.about ? [`- **About:** ${target.about}`] : []),
    `- **Blast radius:** ${upstream.length} upstream · ${downstream.length} downstream · ${files.length} file(s) to check`,
    "",
  ];
  if (upstream.length) {
    L.push("## Upstream (what calls, shows or depends on this)");
    for (const { node, linkType, depth } of upstream) {
      L.push(`${"  ".repeat(Math.min(depth - 1, 3))}- [${linkType}] **${node.label}** (\`${node.id}\`)${node.file ? ` → \`${node.file}\`` : ""}`);
    }
    L.push("");
  }
  if (downstream.length) {
    L.push("## Downstream (what this touches, requires or triggers)");
    for (const { node, linkType, depth } of downstream) {
      L.push(`${"  ".repeat(Math.min(depth - 1, 3))}- [${linkType}] **${node.label}** (\`${node.id}\`)${node.file ? ` → \`${node.file}\`` : ""}`);
    }
    L.push("");
  }
  if (files.length) {
    L.push("## Exact files to inspect before editing (minimal context)");
    for (const f of files) L.push(`- \`${f}\``);
    L.push("");
  }
  if (perms.length || tables.length) {
    L.push("## Invariants to preserve");
    if (perms.length) L.push(`- **Permissions:** \`${perms.join("`, `")}\``);
    if (tables.length) L.push(`- **Tables:** ${tables.join(", ")}`);
    L.push("");
  }
  if (tests.length) {
    L.push("## Security tests to re-run after changing this");
    for (const t of [...new Set(tests)]) L.push(`- \`${t}\``);
    L.push("");
  }
  if (relatedIncidents.length) {
    L.push("## Past / open maintenance incidents on this path");
    for (const inc of relatedIncidents) {
      L.push(`- **${inc.id}** (${inc.status}, ${inc.severity}): ${inc.summary}`);
    }
    L.push("");
  }
  L.push("Tip: if Graphify is installed, also run `graphify query` on this symbol for deep code-level call sites.");
  return { ok: true, text: L.join("\n"), files, upstream, downstream };
}

// ---------- 2. Coding Brain: context (token-budget router) ----------
export function renderContext(bp, projectDir, phase, phasesList) {
  const cfg = PHASE_REFS[phase] || { refs: [], companions: [] };
  const inPhase = bp.nodes.filter((n) => n.phase === phase);
  const phaseFiles = [...new Set(inPhase.map((n) => n.file).filter(Boolean))];
  const docsDir = exists(path.join(projectDir, "docs", "nomsmin")) ? "docs/nomsmin" : "docs/nodmin";
  const memFiles = ["session-brief.md", "decisions.md", "progress.md", "lessons.md", "incidents.json"]
    .filter((f) => exists(path.join(projectDir, docsDir, f)))
    .map((f) => `${docsDir}/${f}`);
  const hasGraph = exists(path.join(projectDir, "graphify-out"));

  const L = [
    `# Token-budget context for Phase ${phase}: ${phasesList[phase]} (${bp.meta.site})`,
    "",
    "Load **only** the files below so you stay fast and accurate without burning context:",
    "",
    "## 1. Nomsmin references to read",
    ...cfg.refs.map((r) => `- \`references/${r}\``),
    "",
    "## 2. Project memory to read",
    ...(memFiles.length ? memFiles.map((f) => `- \`${f}\``) : [`- \`${docsDir}/decisions.md\` and \`${docsDir}/progress.md\` (create in Phase 0)`]),
    ...(hasGraph ? ["- `graphify-out/GRAPH_REPORT.md` (query with Graphify instead of grepping whole repo)"] : ["- No Graphify graph yet — use `blueprint.mjs impact <project> <node-id>` before editing shared nodes"]),
    "",
    "## 3. Companion skills to consult (optional, never a blocker)",
    ...cfg.companions.map((c) => `- ${c}`),
    "",
    `## 4. Blueprint files owned by Phase ${phase} (${phaseFiles.length} file${phaseFiles.length === 1 ? "" : "s"})`,
    ...(phaseFiles.length ? phaseFiles.map((f) => `- \`${f}\``) : ["- (none assigned yet — run `blueprint.mjs slice` to inspect)"]),
    "",
    "## 5. Pre-edit & post-edit commands",
    `- Before editing a shared node: \`node <skill-dir>/scripts/blueprint.mjs impact <project> <node-id>\``,
    `- After building Phase ${phase}: \`node <skill-dir>/scripts/blueprint.mjs drift <project>\` then \`blueprint.mjs check <project> --update\``,
  ];
  return L.join("\n");
}

// ---------- 3. Coding Brain: session-brief (instant handoff capsule) ----------
export function renderSessionBrief(bp, projectDir, docsDir, incidents, phasesList) {
  const counts = { tested: 0, built: 0, building: 0, planned: 0 };
  for (const n of bp.nodes) counts[n.status] = (counts[n.status] || 0) + 1;
  const total = bp.nodes.length || 1;
  const donePct = Math.round(((counts.built + counts.tested) / total) * 100);
  let activePhase = 0;
  for (let p = 0; p <= 9; p++) {
    const items = bp.nodes.filter((n) => n.phase === p);
    if (items.some((n) => n.status === "building" || n.status === "planned")) { activePhase = p; break; }
    if (items.length) activePhase = Math.min(p + 1, 9);
  }
  const openInc = incidents.filter((i) => i.status !== "fixed");
  const lessonsPath = path.join(docsDir, "lessons.md");
  const lessonsText = readText(lessonsPath) || "";
  const recentLessons = lessonsText.split(/\r?\n/).filter((l) => l.startsWith("- ")).slice(-5);

  const L = [
    `# Session Brief: ${bp.meta.site}`,
    `generated: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
    "",
    `- **Progress:** ${donePct}% built (${counts.tested} tested · ${counts.built} built · ${counts.building} building · ${counts.planned} planned of ${bp.nodes.length})`,
    `- **Active phase:** Phase ${activePhase} (${phasesList[activePhase]})`,
    `- **Open incidents:** ${openInc.length}${openInc.length ? ` (${openInc.slice(0, 3).map((i) => `${i.id}: ${i.summary}`).join("; ")})` : " — system healthy"}`,
    `- **Next command:** \`blueprint.mjs context . --phase ${activePhase}\` and \`blueprint.mjs slice . --phase ${activePhase}\``,
    "",
    "## Recent lessons (never repeat these)",
    ...(recentLessons.length ? recentLessons : ["- None recorded yet."]),
    "",
  ];
  return L.join("\n");
}

// ---------- 4. Coding Brain: drift (map vs filesystem + schema + thin-page) ----------
export function runDrift(bp, projectDir, checkResult, incidents = []) {
  const thinViolations = detectThinPageViolations(projectDir);

  // Detect schema tables in Prisma / Drizzle and compare to blueprint table nodes
  const codeTables = new Set();
  const prismaPath = ["prisma/schema.prisma", "src/prisma/schema.prisma"].map((p) => path.join(projectDir, p)).find(exists);
  if (prismaPath) {
    const t = readText(prismaPath) || "";
    for (const m of t.matchAll(/^\s*model\s+(\w+)\s*{/gm)) codeTables.add(m[1].toLowerCase());
  }
  const walkSchemas = (dir) => {
    if (!exists(dir)) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory() && !["node_modules", ".next", ".git"].includes(e.name)) walkSchemas(full);
      else if (e.isFile() && /\.(ts|js|mjs)$/.test(e.name)) {
        const t = readText(full) || "";
        for (const m of t.matchAll(/pgTable\(\s*["'`](\w+)["'`]/g)) codeTables.add(m[1].toLowerCase());
      }
    }
  };
  walkSchemas(path.join(projectDir, "src", "lib", "db"));
  walkSchemas(path.join(projectDir, "src", "modules"));

  const plannedTables = new Set(bp.nodes.filter((n) => n.type === "table").map((n) => n.id.replace(/^table\./, "").toLowerCase()));
  const plannedTableLabels = new Set(bp.nodes.filter((n) => n.type === "table").map((n) => n.label.toLowerCase()));
  const unmappedTables = [...codeTables].filter((t) => !plannedTables.has(t) && !plannedTableLabels.has(t) && !["session", "account", "verification", "two_factor"].includes(t));

  // Detect unmapped module action/query files
  const mappedFiles = new Set(bp.nodes.filter((n) => n.file).map((n) => n.file));
  const unmappedModuleFiles = [];
  const modRoot = path.join(projectDir, "src", "modules");
  if (exists(modRoot)) {
    const walkMods = (d) => {
      let entries = [];
      try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) walkMods(full);
        else if (/(actions|route)\.(ts|tsx|js)$/.test(e.name)) {
          const rel = path.relative(projectDir, full).split(path.sep).join("/");
          if (!mappedFiles.has(rel)) unmappedModuleFiles.push(rel);
        }
      }
    };
    walkMods(modRoot);
  }

  const openCriticalHigh = incidents.filter((i) => i.status !== "fixed" && ["critical", "high"].includes(i.severity));
  const report = {
    ...checkResult.report,
    thinPageViolations: thinViolations,
    unmappedTables,
    unmappedModuleFiles,
    openCriticalHighIncidents: openCriticalHigh,
  };

  const hasErrors = Boolean(
    report.missingPermissionCheck.length ||
    report.builtButMissing.length ||
    report.thinPageViolations.length ||
    report.openCriticalHighIncidents.length
  );

  const L = [
    `# Coding Brain drift audit: ${bp.meta.site}`,
    "",
    checkResult.text,
    "",
    "## Architectural & Brain Checks",
    `- Thin-page rule (no direct DB imports in pages): ${thinViolations.length ? `✗ ${thinViolations.length} violation(s)` : "✓ clean"}`,
    ...thinViolations.map((f) => `  - \`${f}\` imports DB directly — move queries into \`src/modules/*/queries.ts\``),
    `- Schema tables vs blueprint: ${unmappedTables.length ? `! ${unmappedTables.length} table(s) in code not on map (${unmappedTables.join(", ")})` : "✓ in sync"}`,
    `- Module action files vs blueprint: ${unmappedModuleFiles.length ? `! ${unmappedModuleFiles.length} unmapped action file(s)` : "✓ in sync"}`,
    ...unmappedModuleFiles.map((f) => `  - \`${f}\``),
    `- Open high/critical maintenance incidents: ${openCriticalHigh.length ? `✗ ${openCriticalHigh.length} open` : "✓ none"}`,
    ...openCriticalHigh.map((i) => `  - **${i.id}** (${i.severity}): ${i.summary}`),
  ];
  return { text: L.join("\n"), report, hasErrors };
}

// ---------- 5. Deterministic Scaffolder ----------
export function scaffoldProject(bp, projectDir, renderThemeCss, { dryRun = false, force = false } = {}) {
  const perms = bp.nodes.filter((n) => n.type === "permission").map((n) => ({ id: n.id, key: n.label, about: n.about || "" }));
  const saPerms = perms.filter((p) => /manage_admins|impersonate|purge|backups|integrations/.test(p.key)).map((p) => p.key);
  const actionsAndPages = bp.nodes.filter((n) => ["page", "action"].includes(n.type)).map((n) => ({ id: n.id, label: n.label, route: n.route || "" }));

  const files = [
    {
      rel: "src/lib/auth/permissions.ts",
      content: [
        `// Generated by Nomsmin from docs/nomsmin/blueprint.json (${bp.meta.site}).`,
        `// Re-run \`blueprint.mjs scaffold\` whenever permissions change so typos fail the build.`,
        "",
        "export const PERMISSIONS = {",
        ...perms.map((p) => `  ${JSON.stringify(p.key)}: ${JSON.stringify(p.about || p.key)},`),
        "} as const;",
        "",
        "export type Permission = keyof typeof PERMISSIONS;",
        "",
        `export const SUPER_ADMIN_ONLY: ReadonlySet<Permission> = new Set([${saPerms.map((k) => JSON.stringify(k)).join(", ")}]);`,
        "",
        "export type StaffRole = 'super_admin' | 'admin' | 'moderator' | 'customer';",
        "",
        "export function hasPermission(role: StaffRole, granted: readonly string[], perm: Permission): boolean {",
        "  if (role === 'super_admin') return true;",
        "  if (role === 'admin') return !SUPER_ADMIN_ONLY.has(perm);",
        "  if (role === 'moderator') return granted.includes(perm);",
        "  return false;",
        "}",
        "",
      ].join("\n"),
    },
    {
      rel: "src/styles/theme.css",
      content: renderThemeCss(bp),
    },
    {
      rel: "src/lib/maintenance/incidents.ts",
      content: [
        `// Generated by Nomsmin from docs/nomsmin/blueprint.json (${bp.meta.site}).`,
        "// Plain-language Maintenance Console reporter: turns runtime failures into",
        "// human sentences linked to exact Blueprint nodes (never logs passwords or tokens).",
        "",
        "export const BLUEPRINT_NODES = {",
        ...actionsAndPages.map((n) => `  ${JSON.stringify(n.id)}: { label: ${JSON.stringify(n.label)}, route: ${JSON.stringify(n.route)} },`),
        "} as const;",
        "",
        "export type BlueprintNodeId = keyof typeof BLUEPRINT_NODES;",
        "",
        "export interface PlainIncidentInput {",
        "  node: BlueprintNodeId;",
        "  who: string;        // e.g. 'Customer #usr_123' or 'Moderator Sara' (no passwords/tokens)",
        "  what: string;       // e.g. 'clicked Place Order'",
        "  cause: string;      // plain English reason, e.g. 'bKash payment API timed out'",
        "  severity: 'critical' | 'high' | 'medium' | 'low';",
        "  route?: string;",
        "  requestId?: string;",
        "}",
        "",
        "export function formatIncidentSentence(input: PlainIncidentInput, at = new Date()): string {",
        "  const node = BLUEPRINT_NODES[input.node];",
        "  const where = input.route || node?.route || node?.label || input.node;",
        "  const when = at.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';",
        "  return `At ${when}, ${input.who} ${input.what} on ${where}, and it failed because ${input.cause}.`;",
        "}",
        "",
      ].join("\n"),
    },
  ];

  const written = [], skipped = [];
  for (const f of files) {
    const dest = path.join(projectDir, f.rel);
    if (exists(dest) && !force) {
      skipped.push(f.rel);
      continue;
    }
    if (!dryRun) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, f.content);
    }
    written.push(f.rel);
  }
  const L = [
    `# Deterministic scaffold: ${bp.meta.site}${dryRun ? " (dry run)" : ""}`,
    "",
    ...written.map((r) => `- ✓ ${dryRun ? "would write" : "wrote"} \`${r}\``),
    ...skipped.map((r) => `- · skipped existing \`${r}\` (pass \`--force\` to overwrite)`),
  ];
  return { text: L.join("\n"), written, skipped };
}

// ---------- 6. Proof Engine: scaffold-tests ----------
export function renderScaffoldTests(bp, requiredChecksFn) {
  const req = requiredChecksFn(bp);
  const staffActions = bp.nodes.filter((n) => n.type === "action" && n.access === "staff");
  const sysActions = bp.nodes.filter((n) => n.type === "action" && n.access === "system");
  const idorIds = req.ids.filter((id) => id.startsWith("idor."));

  const L = [
    `// Generated by Nomsmin from docs/nomsmin/blueprint.json (${bp.meta.site}).`,
    "// Wire each test to your real staging/test client, then run Vitest with --reporter=json",
    "// and feed the output to: node <skill-dir>/scripts/blueprint.mjs ingest-results <project> <report.json>",
    "",
    'import { describe, it, expect } from "vitest";',
    "",
    `describe("Nomsmin security attack suite: ${bp.meta.site}", () => {`,
    '  describe("authorization", () => {',
    ...staffActions.map((n) => {
      const id = `authz.${n.id}`;
      return `    it("[${id}] ${n.label.replace(/"/g, "'")} rejects unauthorized caller with 403", async () => {\n      // TODO: call ${n.file || "action"} as a moderator/customer lacking required permission\n      expect.fail("Implement direct server-side 403 check for ${id}");\n    });`;
    }),
    "  });",
    "",
    '  describe("payments", () => {',
    ...sysActions.map((n) => {
      const id = `verify.${n.id}`;
      return `    it("[${id}] ${n.label.replace(/"/g, "'")} rejects forged requests and is idempotent", async () => {\n      // Trust rule: ${(n.verify || "verify signature").replace(/\n/g, " ")}\n      expect.fail("Implement forged + replay test for ${id}");\n    });`;
    }),
    "  });",
    "",
    '  describe("idor", () => {',
    ...(idorIds.length
      ? idorIds.map((id) => `    it("[${id}] user A cannot access user B record", async () => {\n      expect.fail("Implement cross-user IDOR test for ${id}");\n    });`)
      : ['    it("[idor.general] user A cannot read user B private rows", async () => {\n      expect.fail("Implement IDOR check");\n    });']),
    "  });",
    "",
    '  describe("core-categories", () => {',
    '    it("[auth.rate-limit] login rate limit trips with 429", async () => { expect.fail("Implement rate-limit test"); });',
    '    it("[injection.xss] stored XSS payloads are inert", async () => { expect.fail("Implement XSS check"); });',
    '    it("[network.headers] CSP, HSTS, nosniff and Referrer-Policy present", async () => { expect.fail("Implement headers check"); });',
    '    it("[secrets.bundle] no secrets in client bundle or git history", async () => { expect.fail("Implement secrets check"); });',
    '    it("[api.validation] unknown fields and oversized payloads rejected", async () => { expect.fail("Implement API validation check"); });',
    "  });",
    "});",
    "",
  ];
  return L.join("\n");
}

// ---------- 7. Proof Engine: ingest-results (Vitest / Playwright JSON -> security-results.json) ----------
function inferCategory(id, title = "") {
  const s = `${id} ${title}`.toLowerCase();
  if (s.startsWith("authz.") || /\b(permission|role|403|admin-protects)\b/.test(s)) return "authorization";
  if (s.startsWith("idor.") || /\bidor\b/.test(s)) return "idor";
  if (s.startsWith("verify.") || /\b(webhook|payment|refund|price|coupon|money)\b/.test(s)) return "payments";
  if (s.startsWith("auth.") || /\b(login|2fa|session|password|reset|rate-limit)\b/.test(s)) return "auth";
  if (s.startsWith("injection.") || /\b(xss|sql|upload|ssrf|redirect)\b/.test(s)) return "injection";
  if (s.startsWith("network.") || /\b(header|csp|hsts|cors|https|exposed)\b/.test(s)) return "network";
  if (s.startsWith("secrets.") || /\b(secret|gitleaks|bundle|audit|env)\b/.test(s)) return "secrets";
  return "api";
}

function inferSeverity(category) {
  if (["authorization", "idor", "payments", "secrets"].includes(category)) return "high";
  if (["auth", "injection"].includes(category)) return "high";
  return "medium";
}

export function ingestTestResults(projectDir, docsDir, reportFile, { targetUrl = "" } = {}) {
  const rawReport = readJson(reportFile);
  if (!rawReport) throw new Error(`Could not read JSON test report at ${reportFile}`);

  const checks = [];
  const extractId = (title) => {
    const m = String(title || "").match(/\[([a-z0-9._-]+)\]/i);
    return m ? m[1] : null;
  };
  const mapStatus = (st) => {
    const s = String(st || "").toLowerCase();
    if (["passed", "expected", "pass", "ok"].includes(s)) return "pass";
    if (["failed", "unexpected", "fail", "timedout"].includes(s)) return "fail";
    return "todo";
  };

  // Vitest / Jest JSON format: { testResults: [ { name, assertionResults: [ { fullName, title, status } ] } ] }
  if (Array.isArray(rawReport.testResults)) {
    for (const suite of rawReport.testResults) {
      const evidence = suite.name ? path.relative(projectDir, suite.name).split(path.sep).join("/") : path.basename(reportFile);
      for (const a of suite.assertionResults || []) {
        const title = a.title || a.fullName || "";
        const id = extractId(title) || extractId(a.fullName) || title.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "").slice(0, 64);
        const category = inferCategory(id, a.fullName || title);
        checks.push({
          id,
          title: title.replace(/^\[[^\]]+\]\s*/, ""),
          category,
          severity: inferSeverity(category),
          status: mapStatus(a.status),
          evidence,
        });
      }
    }
  }
  // Playwright JSON format: { suites: [ ... specs -> tests -> results ] }
  else if (Array.isArray(rawReport.suites)) {
    const walkSuite = (s, file) => {
      const f = s.file || file || path.basename(reportFile);
      for (const sp of s.specs || []) {
        const title = sp.title || "";
        const id = extractId(title) || title.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "").slice(0, 64);
        const statuses = (sp.tests || []).flatMap((t) => (t.results || []).map((r) => r.status));
        const st = statuses.includes("failed") || statuses.includes("timedOut") ? "fail" : statuses.includes("passed") ? "pass" : "todo";
        const category = inferCategory(id, `${s.title || ""} ${title}`);
        checks.push({ id, title: title.replace(/^\[[^\]]+\]\s*/, ""), category, severity: inferSeverity(category), status: st, evidence: f });
      }
      for (const child of s.suites || []) walkSuite(child, f);
    };
    rawReport.suites.forEach((s) => walkSuite(s, ""));
  } else {
    throw new Error("Unsupported JSON report format. Expected Vitest/Jest (`testResults`) or Playwright (`suites`).");
  }

  let gitSha = null;
  try {
    const r = spawnSync("git", ["-C", projectDir, "rev-parse", "--short", "HEAD"], { encoding: "utf8", timeout: 5000 });
    if (r.status === 0) gitSha = r.stdout.trim();
  } catch {}

  const out = {
    tool: Array.isArray(rawReport.testResults) ? "vitest (ingested by Nomsmin)" : "playwright (ingested by Nomsmin)",
    target: targetUrl || "staging",
    ran_at: new Date().toISOString(),
    commit: gitSha,
    source_report: path.basename(reportFile),
    checks,
  };
  const outPath = path.join(docsDir, "security-results.json");
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  const passed = checks.filter((c) => c.status === "pass").length;
  const failed = checks.filter((c) => c.status === "fail").length;
  return { outPath, total: checks.length, passed, failed, gitSha };
}

// ---------- 8. Plain-Language Maintenance Console (incidents.json + lessons.md) ----------
export function loadIncidents(docsDir) {
  const data = readJson(path.join(docsDir, "incidents.json"));
  return Array.isArray(data?.incidents) ? data.incidents : [];
}

export function saveIncidents(docsDir, site, incidents) {
  fs.mkdirSync(docsDir, { recursive: true });
  const outPath = path.join(docsDir, "incidents.json");
  const payload = {
    nomsmin_incidents: 1,
    site,
    updated: new Date().toISOString(),
    incidents,
  };
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
  return outPath;
}

export function addIncident(bp, docsDir, opts) {
  const list = loadIncidents(docsDir);
  const nextNum = list.reduce((max, i) => Math.max(max, Number(String(i.id || "").replace(/\D/g, "")) || 0), 0) + 1;
  const id = `INC-${String(nextNum).padStart(2, "0")}`;
  const node = opts.node ? bp.byId.get(opts.node) : null;
  const when = new Date().toISOString();
  const who = opts.who || "A user";
  const what = opts.what || (node ? `used ${node.label}` : "triggered an action");
  const where = opts.route || node?.route || node?.label || "the site";
  const cause = opts.cause || "an unexpected error occurred";
  const severity = ["critical", "high", "medium", "low"].includes(opts.severity) ? opts.severity : "high";
  const summary = `At ${when.replace("T", " ").slice(0, 16)} UTC, ${who} ${what} on ${where}, and it failed because ${cause}.`;
  const entry = {
    id,
    status: "open",
    severity,
    occurred_at: when,
    node: node ? node.id : (opts.node || null),
    route: where,
    who,
    what,
    cause,
    summary,
    count: 1,
    next_step: opts.nextStep || "Run `blueprint.mjs impact` on this node, write a failing regression test, fix it, then resolve this incident.",
    fix: null,
    commit: null,
    resolved_at: null,
    lesson: null,
  };
  list.unshift(entry);
  const outPath = saveIncidents(docsDir, bp.meta.site, list);
  return { entry, outPath };
}

export function resolveIncident(bp, docsDir, id, opts) {
  const list = loadIncidents(docsDir);
  const inc = list.find((i) => i.id.toLowerCase() === String(id).toLowerCase());
  if (!inc) return { ok: false, message: `Incident "${id}" not found in incidents.json.` };
  inc.status = "fixed";
  inc.resolved_at = new Date().toISOString();
  inc.fix = opts.fix || "Fixed and verified with regression test.";
  if (opts.commit) inc.commit = opts.commit;
  if (opts.lesson) inc.lesson = opts.lesson;
  saveIncidents(docsDir, bp.meta.site, list);

  if (opts.lesson) {
    const lessonsPath = path.join(docsDir, "lessons.md");
    const header = exists(lessonsPath) ? "" : `# Project lessons: ${bp.meta.site}\n\nAnti-regression memory written when bugs or incidents are fixed. Read at the start of every phase so solved mistakes never return.\n\n`;
    const line = `- **${inc.id}** (${inc.resolved_at.slice(0, 10)}${inc.node ? `, \`${inc.node}\`` : ""}): ${opts.lesson}\n`;
    fs.appendFileSync(lessonsPath, header + line);
  }
  return { ok: true, entry: inc };
}

// ---------- 9. Single Release Gate ----------
export function runReleaseGate(bp, v, projectDir, docsDir, driftResult, { certified = false } = {}) {
  const failures = [];
  if (v.errors.length) failures.push(`blueprint.json has ${v.errors.length} validation error(s)`);
  if (driftResult.report.missingPermissionCheck.length) failures.push(`${driftResult.report.missingPermissionCheck.length} staff action(s) missing server-side permission checks`);
  if (driftResult.report.builtButMissing.length) failures.push(`${driftResult.report.builtButMissing.length} built/tested node(s) missing files`);
  if (driftResult.report.thinPageViolations.length) failures.push(`${driftResult.report.thinPageViolations.length} page(s) import the database directly (violates thin-page rule)`);
  if (driftResult.report.openCriticalHighIncidents.length) failures.push(`${driftResult.report.openCriticalHighIncidents.length} open high/critical maintenance incident(s)`);

  const tokenScan = scanRawColors(projectDir);
  if (tokenScan.findings.length) failures.push(`${tokenScan.findings.length} raw colour literal(s) outside theme.css`);

  if (certified) {
    const cert = readJson(path.join(docsDir, "certificate.json"));
    if (!cert) failures.push("no security certificate.json (run `blueprint.mjs certify`)");
    else if (Date.parse(cert.valid_until) < Date.now()) failures.push(`security certificate expired on ${cert.valid_until.slice(0, 10)}`);
  }

  const L = [
    `# Nomsmin release gate: ${bp.meta.site}`,
    "",
    ...(failures.length
      ? [`✗ **GATE FAILED (${failures.length} blocker${failures.length === 1 ? "" : "s"})**`, ...failures.map((f) => `  - ${f}`)]
      : ["✓ **GATE PASSED** — blueprint valid, permissions checked, no thin-page DB leaks, no raw colours outside theme.css, no open high/critical incidents" + (certified ? ", security certificate valid." : ".")]),
  ];
  return { ok: failures.length === 0, text: L.join("\n"), failures };
}
