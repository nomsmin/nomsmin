#!/usr/bin/env node
// Nomsmin project scanner. Node 18+, no dependencies.
// Usage: node scan-project.mjs [project-dir] [--md]
// Prints JSON (default) or a short Markdown summary (--md) describing the stack,
// user-like tables, admin routes, conflicts and security red flags.
// Read-only: it never writes to the project.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const asMarkdown = args.includes("--md");
const root = path.resolve(args.find((a) => !a.startsWith("--")) || process.cwd());

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "build", "out", "coverage", "graphify-out",
  ".turbo", ".vercel", ".cache", ".output", ".svelte-kit", "vendor", ".venv", "venv", "__pycache__",
  ".claude", ".agents", ".codex", ".cursor", ".gemini", ".github", ".opencode",
]);
const CODE_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".prisma", ".sql", ".vue", ".svelte"]);
const MAX_FILES = 6000;
const MAX_BYTES = 512 * 1024;

const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
const readText = (p) => { try { return fs.readFileSync(p, "utf8"); } catch { return null; } };
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };
const rel = (p) => path.relative(root, p).split(path.sep).join("/");

if (!exists(root)) {
  console.error(JSON.stringify({ error: `Project directory not found: ${root}` }));
  process.exit(1);
}

// ---------- collect files ----------
const files = [];
const envFiles = [];
(function walk(dir, depth) {
  if (files.length >= MAX_FILES || depth > 12) return;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      // skip agent skill folders (anything containing a SKILL.md): they're tooling, not the app
      if (!SKIP_DIRS.has(e.name) && !exists(path.join(full, "SKILL.md"))) walk(full, depth + 1);
    } else if (e.isFile()) {
      if (/^\.env(\..*)?$/.test(e.name)) envFiles.push(full);
      if (CODE_EXT.has(path.extname(e.name))) files.push(full);
      if (files.length >= MAX_FILES) return;
    }
  }
})(root, 0);

const contents = new Map();
const content = (f) => {
  if (!contents.has(f)) {
    let t = null;
    try { if (fs.statSync(f).size <= MAX_BYTES) t = fs.readFileSync(f, "utf8"); } catch {}
    contents.set(f, t);
  }
  return contents.get(f);
};

// ---------- package.json(s) ----------
const pkgPaths = [path.join(root, "package.json")];
for (const ws of ["apps", "packages"]) {
  const d = path.join(root, ws);
  if (exists(d)) for (const sub of fs.readdirSync(d)) pkgPaths.push(path.join(d, sub, "package.json"));
}
const pkgs = pkgPaths.filter(exists).map((p) => ({ path: rel(p), json: readJson(p) || {} }));
const deps = {};
for (const { json } of pkgs) Object.assign(deps, json.dependencies, json.devDependencies);
const has = (name) => Object.prototype.hasOwnProperty.call(deps, name);
const hasPrefix = (prefix) => Object.keys(deps).some((d) => d.startsWith(prefix));
const pick = (table) => Object.entries(table).filter(([, test]) => test()).map(([label]) => label);

// ---------- stack detection ----------
const framework = pick({
  [`next${has("next") ? "@" + deps.next : ""}`]: () => has("next"),
  remix: () => hasPrefix("@remix-run/") || has("react-router") && exists(path.join(root, "app", "routes")),
  sveltekit: () => has("@sveltejs/kit"),
  nuxt: () => has("nuxt"),
  astro: () => has("astro"),
  express: () => has("express"),
  nestjs: () => has("@nestjs/core"),
  hono: () => has("hono"),
  laravel: () => exists(path.join(root, "artisan")),
  django: () => exists(path.join(root, "manage.py")),
  rails: () => exists(path.join(root, "Gemfile")) && exists(path.join(root, "config", "routes.rb")),
});

const router = [];
if (["app", "src/app"].some((d) => exists(path.join(root, d)))) router.push("app-router");
if (["pages", "src/pages"].some((d) => exists(path.join(root, d)))) router.push("pages-router");

const auth = pick({
  "next-auth / Auth.js": () => has("next-auth") || hasPrefix("@auth/"),
  "better-auth": () => has("better-auth"),
  clerk: () => hasPrefix("@clerk/"),
  "supabase-auth": () => has("@supabase/auth-helpers-nextjs") || has("@supabase/ssr") || has("@supabase/auth-js"),
  lucia: () => has("lucia") || hasPrefix("@lucia-auth/"),
  firebase: () => has("firebase") || has("firebase-admin"),
  passport: () => has("passport"),
  "kinde": () => hasPrefix("@kinde-oss/"),
  "workos": () => hasPrefix("@workos-inc/"),
});
// Home-made auth only counts when no auth library is present (auth libraries depend on jose/bcrypt too).
if (auth.length === 0 && (has("jsonwebtoken") || has("jose")) && (has("bcrypt") || has("bcryptjs") || has("argon2"))) auth.push("custom (jsonwebtoken/jose + bcrypt)");

const orm = pick({
  prisma: () => has("prisma") || has("@prisma/client"),
  drizzle: () => has("drizzle-orm"),
  typeorm: () => has("typeorm"),
  sequelize: () => has("sequelize"),
  mongoose: () => has("mongoose"),
  knex: () => has("knex"),
  kysely: () => has("kysely"),
  mikroorm: () => has("@mikro-orm/core"),
});

const database = pick({
  postgres: () => has("pg") || has("postgres") || has("@neondatabase/serverless") || has("@vercel/postgres") || has("@supabase/supabase-js"),
  mysql: () => has("mysql2") || has("mysql") || has("@planetscale/database"),
  mongodb: () => has("mongodb") || has("mongoose"),
  sqlite: () => has("better-sqlite3") || has("@libsql/client") || has("sqlite3"),
});
// Prisma datasource provider
const prismaSchemaPath = ["prisma/schema.prisma", "schema.prisma", "src/prisma/schema.prisma"].map((p) => path.join(root, p)).find(exists);
const prismaSchema = prismaSchemaPath ? readText(prismaSchemaPath) : null;
if (prismaSchema) {
  const m = prismaSchema.match(/datasource\s+\w+\s*{[^}]*provider\s*=\s*"(\w+)"/);
  if (m && !database.includes(m[1].replace("postgresql", "postgres"))) database.push(m[1].replace("postgresql", "postgres"));
}

const payments = pick({
  stripe: () => has("stripe") || has("@stripe/stripe-js"),
  sslcommerz: () => Object.keys(deps).some((d) => /sslcommerz/i.test(d)),
  bkash: () => Object.keys(deps).some((d) => /bkash/i.test(d)),
  paypal: () => hasPrefix("@paypal/"),
  razorpay: () => has("razorpay"),
  lemonsqueezy: () => hasPrefix("@lemonsqueezy/"),
  paddle: () => hasPrefix("@paddle/"),
});

const ui = pick({
  tailwind: () => has("tailwindcss"),
  "shadcn/ui": () => exists(path.join(root, "components.json")),
  "base-ui": () => has("@base-ui-components/react") || has("@base-ui/react"),
  radix: () => hasPrefix("@radix-ui/"),
  mui: () => has("@mui/material"),
  chakra: () => has("@chakra-ui/react"),
  antd: () => has("antd"),
  cmdk: () => has("cmdk"),
  sonner: () => has("sonner"),
  motion: () => has("motion") || has("framer-motion"),
  "tanstack-table": () => has("@tanstack/react-table"),
  "tanstack-query": () => has("@tanstack/react-query"),
});

const tests = pick({
  vitest: () => has("vitest"),
  jest: () => has("jest"),
  playwright: () => has("@playwright/test"),
  cypress: () => has("cypress"),
});

const other = pick({
  "env validation": () => hasPrefix("@t3-oss/env") || has("envalid"),
  zod: () => has("zod"),
  sentry: () => hasPrefix("@sentry/"),
  "pg-boss": () => has("pg-boss"),
  inngest: () => has("inngest"),
  "trigger.dev": () => hasPrefix("@trigger.dev/"),
  resend: () => has("resend"),
  posthog: () => has("posthog-js") || has("posthog-node"),
  "next-intl": () => has("next-intl"),
});

// ---------- user-like tables ----------
const USERISH = /^(user|users|account|accounts|customer|customers|member|members|profile|profiles|admin|admins|staff|person|people|auth_user)$/i;
const userTables = [];
if (prismaSchema) {
  for (const m of prismaSchema.matchAll(/^\s*model\s+(\w+)\s*{/gm)) {
    if (USERISH.test(m[1])) userTables.push({ name: m[1], source: rel(prismaSchemaPath), kind: "prisma model" });
  }
}
for (const f of files) {
  const ext = path.extname(f);
  if (![".ts", ".js", ".mjs", ".sql"].includes(ext)) continue;
  const t = content(f);
  if (!t) continue;
  if (ext === ".sql") {
    for (const m of t.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?["`]?(?:\w+["`]?\.)?["`]?(\w+)["`]?/gi)) {
      if (USERISH.test(m[1])) userTables.push({ name: m[1], source: rel(f), kind: "sql" });
    }
  } else {
    for (const m of t.matchAll(/(?:pgTable|mysqlTable|sqliteTable)\(\s*["'`](\w+)["'`]/g)) {
      if (USERISH.test(m[1])) userTables.push({ name: m[1], source: rel(f), kind: "drizzle" });
    }
    for (const m of t.matchAll(/(?:mongoose\.)?model\(\s*["'`](\w+)["'`]/g)) {
      if (USERISH.test(m[1])) userTables.push({ name: m[1], source: rel(f), kind: "mongoose" });
    }
  }
}
// de-duplicate by name+source
const seenTables = new Set();
const uniqueUserTables = userTables.filter((t) => {
  const k = `${t.name.toLowerCase()}|${t.source}`;
  if (seenTables.has(k)) return false;
  seenTables.add(k);
  return true;
});

// ---------- admin routes ----------
const adminRoutes = new Set();
for (const f of files) {
  const r = rel(f);
  const m = r.match(/^(?:src\/)?(?:app|pages)\/(?:.*\/)?(admin|dashboard|backoffice|back-office|cms|manage)(?:\/|\.)/i);
  if (m) adminRoutes.add(r.slice(0, r.toLowerCase().indexOf(m[1].toLowerCase()) + m[1].length));
}

// ---------- git ----------
const git = { isRepo: exists(path.join(root, ".git")), tracked: null };
if (git.isRepo) {
  try {
    const r = spawnSync("git", ["-C", root, "ls-files"], { encoding: "utf8", timeout: 10000 });
    if (r.status === 0) git.tracked = new Set(r.stdout.split(/\r?\n/).filter(Boolean));
  } catch {}
}
const gitignore = readText(path.join(root, ".gitignore")) || "";
const envIgnored = /^\s*\.env(\*|\.\*|\.local)?\s*$/m.test(gitignore) || /^\s*\.env\*?\s*$/m.test(gitignore);

// ---------- red flags ----------
const redFlags = [];
const flag = (severity, id, message, list = []) => {
  if (list.length === 0 && id !== "no-tests" && id !== "no-migrations" && id !== "env-not-ignored" && id !== "no-env-validation") return;
  redFlags.push({ severity, id, message, files: list.slice(0, 15), count: list.length });
};

// committed / un-ignored env files
const realEnv = envFiles.filter((f) => !/\.example$|\.sample$|\.template$/.test(f));
if (realEnv.length) {
  const trackedEnv = git.tracked ? realEnv.filter((f) => git.tracked.has(rel(f))) : [];
  if (trackedEnv.length) flag("high", "env-committed", ".env file(s) are tracked by git. Remove from the index AND rotate every key in them (git history keeps old values).", trackedEnv.map(rel));
  else if (!envIgnored) flag("high", "env-not-ignored", ".env file(s) exist but .gitignore does not ignore .env*; they could be committed by accident.", realEnv.map(rel));
}

const secretPatterns = /\b(sk_live_[0-9a-zA-Z]{10,}|sk_test_[0-9a-zA-Z]{10,}|whsec_[0-9a-zA-Z]{10,}|AKIA[0-9A-Z]{16}|ghp_[0-9a-zA-Z]{30,}|xox[baprs]-[0-9a-zA-Z-]{10,}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----)/;
const clientRoleCheck = /(session\??\.user\??\.role|user\??\.role|\.isAdmin|role\s*[!=]==?\s*["'](?:admin|super_?admin|moderator)["'])/;
const hardcoded = [], clientChecks = [], dangerousHtml = [], rawSql = [], wildcardCors = [], publicSecrets = [];
for (const f of files) {
  const t = content(f);
  if (!t) continue;
  const r = rel(f);
  if (secretPatterns.test(t)) hardcoded.push(r);
  if (/^\s*["']use client["']/m.test(t) && clientRoleCheck.test(t)) clientChecks.push(r);
  if (t.includes("dangerouslySetInnerHTML")) dangerousHtml.push(r);
  if (/\$(?:query|execute)RawUnsafe\(|sql\.raw\(|\.query\(\s*[`"'][^`"']*\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^`]*\$\{|\.query\(\s*["'][^"']*\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^"']*["']\s*\+/i.test(t)) rawSql.push(r);
  if (/Access-Control-Allow-Origin["']?\s*[,:]\s*["']\*["']|origin\s*:\s*["']\*["']|\bcors\(\s*\)/.test(t)) wildcardCors.push(r);
  if (/NEXT_PUBLIC_\w*(SECRET|PRIVATE|SERVICE_ROLE|PASSWORD|DATABASE_URL|WEBHOOK)/.test(t)) publicSecrets.push(r);
}
for (const f of realEnv) {
  const t = readText(f) || "";
  if (/^NEXT_PUBLIC_\w*(SECRET|PRIVATE|SERVICE_ROLE|PASSWORD|DATABASE_URL|WEBHOOK)\w*\s*=/m.test(t)) publicSecrets.push(rel(f));
}
flag("high", "hardcoded-secrets", "Secret-looking keys found in source files. Move to env vars and rotate them.", hardcoded);
flag("high", "client-only-role-check", "Role/admin checks inside 'use client' components. Fine for hiding UI, but verify the same check happens on the server (layout, server actions, API routes); otherwise it's bypassable.", clientChecks);
flag("high", "secret-in-next-public", "NEXT_PUBLIC_ variables that look secret. Anything NEXT_PUBLIC_ ships to the browser.", publicSecrets);
flag("medium", "raw-sql", "Raw or string-built SQL. Make sure every value is parameterised.", rawSql);
flag("medium", "wildcard-cors", "Wildcard CORS. Not safe on endpoints that use cookies or return private data.", wildcardCors);
flag("medium", "dangerously-set-inner-html", "dangerouslySetInnerHTML in use. Make sure content is sanitised (XSS).", dangerousHtml);

const hasMigrations = ["prisma/migrations", "drizzle", "migrations", "db/migrations", "supabase/migrations", "src/db/migrations"].some((d) => exists(path.join(root, d)));
const hasCode = pkgs.length > 0 || framework.length > 0 || Boolean(prismaSchema)
  || ["app", "src", "pages", "server", "api"].some((d) => exists(path.join(root, d)));
if (hasCode && database.length && !hasMigrations) flag("medium", "no-migrations", "A database is used but no migrations folder was found. Baseline the schema as migration 0 before changing it.");
if (hasCode && pkgs.length && tests.length === 0) flag("low", "no-tests", "No test framework found. Add smoke tests for critical paths before changing them.");
if (hasCode && has("next") && !other.includes("env validation") && !files.some((f) => /(^|\/)env\.(ts|mjs|js)$/.test(rel(f)))) flag("low", "no-env-validation", "No env validation found. Missing env vars will fail at runtime instead of at build.");

const middleware = files.filter((f) => /^(src\/)?(middleware|proxy)\.(ts|js)$/.test(rel(f))).map(rel);

// ---------- conflicts ----------
const conflicts = [];
if (auth.length > 1) conflicts.push({ id: "multiple-auth", message: `More than one auth library is installed: ${auth.join(", ")}. Find out which one is live before adding anything. Never add another.` });
const distinctUserTables = [...new Set(uniqueUserTables.map((t) => t.name.toLowerCase().replace(/s$/, "")))];
const peopleTables = distinctUserTables.filter((n) => !["account", "profile", "session"].includes(n));
if (peopleTables.length > 1) conflicts.push({ id: "multiple-user-tables", message: `Several tables may hold people: ${peopleTables.join(", ")}. Ask how they relate before adding roles; never create another.` });
if (orm.length > 1) conflicts.push({ id: "multiple-orms", message: `More than one ORM/query builder: ${orm.join(", ")}. Use the one that owns the user table.` });
if (framework.length && !framework.some((f) => f.startsWith("next"))) conflicts.push({ id: "not-nextjs", message: `Framework is ${framework.join(", ")}, not Next.js. Nomsmin's plan, permission model and checklists still apply; adapt code defaults to this stack and record it in decisions.md.` });
if (database.length && !database.includes("postgres")) conflicts.push({ id: "not-postgres", message: `Database looks like ${database.join(", ")}, not Postgres. Keep it; substitute Postgres-specific advice and record it in decisions.md.` });

// ---------- mode ----------
const nomsminDir = exists(path.join(root, "docs", "nomsmin")) || !exists(path.join(root, "docs", "nodmin")) ? path.join(root, "docs", "nomsmin") : path.join(root, "docs", "nodmin"); // projects started as "Nodmin" keep docs/nodmin
const nomsminState = {
  exists: exists(nomsminDir),
  progress: exists(path.join(nomsminDir, "progress.md")),
  decisions: exists(path.join(nomsminDir, "decisions.md")),
  nomsminVersion: (readText(path.join(nomsminDir, "decisions.md")) || "").match(/nomsmin_version:\s*"?([\d.]+)/)?.[1] || null,
};
const mode = nomsminState.progress ? "resume" : hasCode ? "existing" : "new";

const result = {
  projectDir: root,
  mode,
  nomsminState,
  graphifyOutput: exists(path.join(root, "graphify-out")),
  stack: { framework, router, auth, orm, database, payments, ui, tests, other },
  packageFiles: pkgs.map((p) => p.path),
  userTables: uniqueUserTables,
  adminRoutes: [...adminRoutes],
  middleware,
  migrations: hasMigrations,
  git: { isRepo: git.isRepo, envIgnored },
  conflicts,
  redFlags: redFlags.sort((a, b) => ["high", "medium", "low"].indexOf(a.severity) - ["high", "medium", "low"].indexOf(b.severity)),
  scanned: { codeFiles: files.length, truncated: files.length >= MAX_FILES },
  next:
    mode === "resume" ? "Read docs/nomsmin/progress.md and decisions.md, then continue the current phase."
    : mode === "existing" ? "Existing-project mode: read references/existing-project.md, run Graphify if installed, then write docs/nomsmin/gap-report.md. Stop and ask about any conflicts."
    : "New project: ask the setup questions, then write docs/nomsmin/decisions.md.",
};

if (!asMarkdown) {
  console.log(JSON.stringify(result, null, 2));
} else {
  const s = result.stack;
  const line = (k, v) => `- **${k}:** ${Array.isArray(v) ? (v.length ? v.join(", ") : "none found") : v}`;
  const out = [
    `# Nomsmin scan: ${path.basename(root)}`,
    line("Mode", mode), line("Framework", s.framework), line("Router", s.router), line("Auth", s.auth),
    line("ORM", s.orm), line("Database", s.database), line("Payments", s.payments), line("UI", s.ui), line("Tests", s.tests),
    line("User-like tables", uniqueUserTables.map((t) => `${t.name} (${t.source})`)),
    line("Admin routes", result.adminRoutes), line("Migrations", hasMigrations ? "yes" : "no"),
    "", "## Conflicts", ...(conflicts.length ? conflicts.map((c) => `- ${c.message}`) : ["- none"]),
    "", "## Red flags", ...(result.redFlags.length ? result.redFlags.map((f) => `- **${f.severity}** ${f.message}${f.files.length ? ` (${f.files.join(", ")})` : ""}`) : ["- none"]),
    "", `**Next:** ${result.next}`,
  ];
  console.log(out.join("\n"));
}
