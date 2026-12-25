// Nomsmin Coding Brain, Scaffolder, Proof Engine & Plain-Language Maintenance Console.
// Imported by blueprint.mjs. Node 18+, zero dependencies.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { scanRawColors } from "./check-tokens.mjs";

const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
const readText = (p) => { try { return fs.readFileSync(p, "utf8"); } catch { return null; } };
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };

// Three build levels. Basic was called "Lean Launch" and Advanced was "Full System"; old names still load.
export const BASIC_PHASES = ["Plan", "Live App & Foundation", "Auth, Core & Owner Admin", "Payments & Deploy", "Launch Security Check"];
export const LEAN_PHASES = BASIC_PHASES;
export const INTERMEDIATE_PHASES = ["Plan", "Foundation & Live Screen", "Auth & Staff Roles", "Admin & Core Features", "Payments, Emails & Deploy", "Content & Customer Side", "Launch & Attack Check"];
export const ADVANCED_PHASES = ["Plan", "Foundation", "Auth and roles", "Admin shell", "Products and orders", "Payments", "Website content", "Customer side", "Launch check", "Add-ons"];
export const TRACKS = {
  basic: { label: "Basic build", phases: BASIC_PHASES },
  intermediate: { label: "Intermediate build", phases: INTERMEDIATE_PHASES },
  advanced: { label: "Advanced build", phases: ADVANCED_PHASES },
};
export function normaliseTrack(t) {
  const v = String(t || "").toLowerCase();
  if (v === "basic" || v === "lean") return "basic";
  if (v === "intermediate" || v === "medium") return "intermediate";
  return "advanced"; // "advanced", "full", or no track (blueprints made before levels existed)
}
export function trackInfo(track) {
  const t = normaliseTrack(track);
  return { track: t, ...TRACKS[t], maxPhase: TRACKS[t].phases.length - 1, summary: `${TRACKS[t].label} (${TRACKS[t].phases.length} phases)` };
}

const BASIC_PHASE_REFS = {
  0: { refs: ["basic-build.md", "design-invention.md (§ 1–6)"], companions: ["impeccable (optional brand polish)"] },
  1: { refs: ["basic-build.md (§ Phase 1)", "design-invention.md (§ 5, 7–9)", "brand-theme.md (§ One theme file)", "motion.md (§ Pick a level, The tokens, Basic level)", "visual-design.md"], companions: ["ponytail (minimal setup)", "impeccable (design direction, if installed)", "emil-kowalski (motion, if installed)"] },
  2: { refs: ["basic-build.md (§ Phase 2)", "roles-permissions.md (§ Enforcement)", "security.md (§ Auth and access)", "motion.md (§ your level, Quiet admin)", "visual-design.md (§ Screenshot loop, Done when)"], companions: ["ponytail", "emil-kowalski (motion, if installed)"] },
  3: { refs: ["basic-build.md (§ Phase 3)", "payments-events.md (§ Server decides amount + Webhooks)", "customer-side.md (§ Analytics and the goal, Spam protection, Technical SEO)", "performance.md (§ Database connections)", "motion.md (§ Reduced motion, Done when)"], companions: ["ponytail"] },
  4: { refs: ["basic-build.md (§ Phase 4)", "security.md (§ Find, fix and retest)", "launch-check.md (§ 2b, 2c)", "performance.md (§ Measuring it)"], companions: ["ponytail-review"] },
};

const INTERMEDIATE_PHASE_REFS = {
  0: { refs: ["intermediate-build.md", "architecture.md (§ 1–4)", "blueprint.md", "content.md (§ Content plan)", "design-invention.md (§ 1–6)", "packs.md", "risk-flags.md"], companions: ["graphify (existing code)", "egm (blueprint review)"] },
  1: { refs: ["intermediate-build.md (§ Phase 1)", "build-phases.md (§ Phase 1)", "performance.md (§ Database connections)", "design-invention.md (§ 5, 7–9)", "brand-theme.md (§ One theme file)", "forms-errors-media.md (§ 1–2)", "security.md (§ Secrets, Network)", "motion.md (§ Pick a level, The tokens, Basic level)", "visual-design.md"], companions: ["ponytail (minimal setup)", "impeccable (design direction)"] },
  2: { refs: ["intermediate-build.md (§ Phase 2)", "roles-permissions.md", "security.md (§ Auth and access)"], companions: ["ponytail", "security-review (if installed)"] },
  3: { refs: ["intermediate-build.md (§ Phase 3)", "admin-panel.md", "products-orders.md", "ui-patterns.md (§ Cards & Admin defaults)", "motion.md (§ Intermediate level, Quiet admin)", "visual-design.md (§ Section pattern library, Screenshot loop)", "maintenance-console.md", "ai-box.md (if ai_box is on)"], companions: ["impeccable (design direction)", "emil-kowalski (motion)", "ponytail"] },
  4: { refs: ["intermediate-build.md (§ Phase 4)", "payments-events.md", "deployment-ops.md (§ 3 Jobs)", "risk-flags.md (#2, #3)"], companions: ["ponytail", "graphify"] },
  5: { refs: ["intermediate-build.md (§ Phase 5)", "content.md", "customer-side.md", "ui-patterns.md (§ Storefront defaults)", "motion.md (§ Intermediate level, Reduced motion, Done when)", "visual-design.md", "performance.md (§ Front end)"], companions: ["impeccable", "emil-kowalski (break-ui, mobile-native)"] },
  6: { refs: ["intermediate-build.md (§ Phase 6)", "launch-check.md", "attack-tests.md", "security.md (§ Find, fix and retest)", "performance.md (§ Measuring it, Budgets)", "deployment-ops.md (§ 4–6)"], companions: ["ponytail-review", "browser-qa / verification-loop (if installed)"] },
};

const PHASE_REFS = {
  0: { refs: ["architecture.md (§ 1–4)", "blueprint.md", "content.md (§ Content plan)", "design-invention.md (§ 1–6)", "packs.md", "risk-flags.md"], companions: ["graphify (existing code)", "egm (blueprint review)"] },
  1: { refs: ["architecture.md (§ 1–3)", "build-phases.md (§ Phase 1)", "performance.md (§ Database connections)", "design-invention.md (§ 5, 7–9)", "forms-errors-media.md (§ 1–2)", "security.md (§ Secrets, Network)", "motion.md (§ Pick a level, The tokens)", "visual-design.md (§ Ban list, Type, Screenshot loop)"], companions: ["ponytail (minimal setup)"] },
  2: { refs: ["roles-permissions.md", "security.md (§ Auth and access)"], companions: ["ponytail", "security-review (if installed)"] },
  3: { refs: ["admin-panel.md", "ui-patterns.md (§ Cards & Admin defaults)", "motion.md (§ your level, Quiet admin; Emil's values win if installed)", "visual-design.md (§ Ban list, Screenshot loop)", "brand-theme.md (§ Admin theme)", "maintenance-console.md", "ai-box.md (if ai_box is on)"], companions: ["impeccable (design direction)", "emil-kowalski (motion)", "ponytail"] },
  4: { refs: ["products-orders.md", "forms-errors-media.md (§ 3–4)", "performance.md (§ Back end)"], companions: ["ponytail", "graphify (impact queries)"] },
  5: { refs: ["payments-events.md", "deployment-ops.md (§ 3 Jobs)", "risk-flags.md (#2, #3)"], companions: ["ponytail", "graphify"] },
  6: { refs: ["content.md", "design-invention.md (§ 4–9)", "brand-theme.md (§ Branding editor)", "ui-patterns.md (§ Storefront defaults)", "motion.md (§ your level)", "visual-design.md"], companions: ["impeccable", "emil-kowalski", "stageshow (marketing shots)"] },
  7: { refs: ["customer-side.md", "performance.md (§ Front end)", "motion.md (§ Reduced motion, Loops and performance, Done when)", "visual-design.md (§ Screenshot loop, Done when)"], companions: ["impeccable", "emil-kowalski (break-ui, mobile-native)"] },
  8: { refs: ["launch-check.md", "attack-tests.md", "security.md (§ Find, fix and retest)", "performance.md (§ Database connections, Measuring it, Budgets)", "deployment-ops.md (§ 4–6)"], companions: ["ponytail-review", "browser-qa / verification-loop (if installed)"] },
  9: { refs: ["addons.md"], companions: ["ponytail", "impeccable", "emil-kowalski"] },
};

const PHASE_REFS_BY_TRACK = { basic: BASIC_PHASE_REFS, intermediate: INTERMEDIATE_PHASE_REFS, advanced: PHASE_REFS };

// Clean, modern palettes (references/visual-design.md, section 1): white or black pages, neutral greys, one vivid accent.
const LEAN_PRESETS = {
  "warm-craft": { fonts: {display: "Bricolage Grotesque", body: "Inter", mono: "DM Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#e8460f", accent: "#0a0a0a", focus: "#e8460f"}, dark: {background: "#0a0a0a", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#ff6a2b", accent: "#f4f4f0", focus: "#ff6a2b"}, shape: {radiusSm: "12px", radiusMd: "999px", radiusLg: "28px", borderWidth: "1px", spaceBase: "4px"} },
  "swiss-saas": { fonts: {display: "Plus Jakarta Sans", body: "Inter", mono: "JetBrains Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#2140e8", accent: "#0a0a0a", focus: "#2140e8"}, dark: {background: "#000000", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#6b80ff", accent: "#f4f4f0", focus: "#6b80ff"}, shape: {radiusSm: "8px", radiusMd: "10px", radiusLg: "16px", borderWidth: "1px", spaceBase: "4px"} },
  "editorial": { fonts: {display: "Playfair Display", body: "DM Sans", mono: "DM Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#0a0a0a", accent: "#e5321b", focus: "#0a0a0a"}, dark: {background: "#000000", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#f4f4f0", accent: "#ff5c47", focus: "#f4f4f0"}, shape: {radiusSm: "2px", radiusMd: "2px", radiusLg: "4px", borderWidth: "1px", spaceBase: "4px"} },
  "clinical": { fonts: {display: "Outfit", body: "Inter", mono: "DM Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#0e7490", accent: "#15803d", focus: "#0e7490"}, dark: {background: "#0a0a0a", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#22d3ee", accent: "#4ade80", focus: "#22d3ee"}, shape: {radiusSm: "8px", radiusMd: "12px", radiusLg: "20px", borderWidth: "1px", spaceBase: "4px"} },
  "minimal": { fonts: {display: "Space Grotesk", body: "Inter", mono: "Fira Code"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#0a0a0a", accent: "#2563eb", focus: "#2563eb"}, dark: {background: "#000000", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#f4f4f0", accent: "#60a5fa", focus: "#60a5fa"}, shape: {radiusSm: "4px", radiusMd: "6px", radiusLg: "10px", borderWidth: "1px", spaceBase: "4px"} },
  "bold-retail": { fonts: {display: "Sora", body: "Manrope", mono: "DM Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#d61f26", accent: "#0a0a0a", focus: "#d61f26"}, dark: {background: "#0a0a0a", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#ff4d55", accent: "#f4f4f0", focus: "#ff4d55"}, shape: {radiusSm: "6px", radiusMd: "10px", radiusLg: "14px", borderWidth: "1px", spaceBase: "4px"} },
  "dark-performance": { mode: "dark", fonts: {display: "Oswald", body: "Inter", mono: "JetBrains Mono"}, colors: {background: "#ffffff", surface: "#f5f5f5", surface2: "#ebebeb", text: "#0a0a0a", muted: "#5e5e5e", border: "#e6e6e6", primary: "#0a0a0a", accent: "#65a30d", focus: "#0a0a0a"}, dark: {background: "#0a0a0a", surface: "#141414", surface2: "#1c1c1c", text: "#f4f4f0", muted: "#a3a3a3", border: "#262626", primary: "#c6f432", accent: "#c6f432", focus: "#c6f432"}, shape: {radiusSm: "2px", radiusMd: "2px", radiusLg: "4px", borderWidth: "1px", spaceBase: "4px"} },
};

export const DEFAULT_LEVEL_FOR_TYPE = { content: "basic", store: "intermediate", booking: "intermediate", saas: "advanced" };

export function initLeanBlueprint(projectDir, opts = {}) {
  return initBlueprint(projectDir, { ...opts, level: "basic" });
}

// Starter nodes are written with Basic phase numbers (1 to 3); this moves each to the phase that builds it at the chosen level.
const AUTH_IDS = new Set(["page.sign-in", "perm.admin:access", "table.user", "table.audit_log"]);
const CONTENT_IDS = new Set(["action.content.save", "table.post", "perm.content:edit"]);
function phaseForLevel(level, n) {
  if (level === "basic" || n.phase === undefined || n.phase <= 1) return n.phase;
  if (level === "intermediate") {
    if (AUTH_IDS.has(n.id)) return 2;
    if (n.id === "page.account") return 5;
    if (CONTENT_IDS.has(n.id)) return 5;
    return n.phase === 2 ? 3 : 4;
  }
  if (AUTH_IDS.has(n.id)) return 2;
  if (n.id === "page.admin") return 3;
  if (n.id === "page.account") return 7;
  if (CONTENT_IDS.has(n.id)) return 6;
  return n.phase === 2 ? 4 : 5;
}

export function initBlueprint(projectDir, { name = "My Site", type = "store", preset = "swiss-saas", description = "", level } = {}) {
  const kind = ["store", "saas", "booking", "content"].includes(type) ? type : "store";
  const track = level ? normaliseTrack(level) : DEFAULT_LEVEL_FOR_TYPE[kind];
  const info = trackInfo(track);
  const pr = LEAN_PRESETS[preset] || LEAN_PRESETS["swiss-saas"];
  const brand = {
    name,
    tagline: description || "", // never a tool credit: the owner's own one-line promise goes here
    mode: pr.mode || "auto",
    adminTheme: "neutral-accent",
    logo: { light: "", dark: "", favicon: "", alt: name },
    fonts: pr.fonts,
    typography: {
      display:   { label: "Display (hero)",  font: "display", minSize: "2.75rem",  size: "5.5rem",    weight: 600, lineHeight: 1.0,  letterSpacing: "-0.04em" },
      h1:        { label: "Heading",         font: "display", minSize: "2rem",     size: "3.5rem",    weight: 600, lineHeight: 1.08, letterSpacing: "-0.03em" },
      h2:        { label: "Medium heading",  font: "display", minSize: "1.375rem", size: "1.75rem",   weight: 600, lineHeight: 1.22, letterSpacing: "-0.015em" },
      h3:        { label: "Small heading",   font: "display", minSize: "1.125rem", size: "1.25rem",   weight: 600, lineHeight: 1.3,  letterSpacing: "-0.01em" },
      body1:     { label: "Body 1",          font: "body",    minSize: "1rem",     size: "1.125rem",  weight: 400, lineHeight: 1.6,  letterSpacing: "0em" },
      body2:     { label: "Body 2",          font: "body",    minSize: "0.875rem", size: "0.9375rem", weight: 400, lineHeight: 1.55, letterSpacing: "0em" },
      paragraph: { label: "Paragraph",       font: "body",    minSize: "0.9375rem",size: "1rem",      weight: 400, lineHeight: 1.65, letterSpacing: "0em" },
      caption:   { label: "Caption / Label", font: "body",    minSize: "0.75rem",  size: "0.8125rem", weight: 500, lineHeight: 1.4,  letterSpacing: "0.01em" },
    },
    colors: pr.colors,
    dark: pr.dark,
    status: { success: "#1f884d", warning: "#b7791f", danger: "#c53030", info: "#2563eb" },
    shape: pr.shape,
    motion: { preset: "crisp", level: track },
  };

  const nodes = [
    { id: "page.home", type: "page", label: "Home", area: "storefront", route: "/", file: "src/app/page.tsx", phase: 1, status: "planned", about: "Live branded landing screen built in Phase 1." },
    { id: "page.sign-in", type: "page", label: "Sign in", area: "account", access: "public", route: "/sign-in", parent: "page.home", file: "src/app/(account)/sign-in/page.tsx", phase: 2, status: "planned", about: "Email and password login for customers and owner." },
    { id: "page.admin", type: "page", label: "Owner dashboard", area: "admin", route: "/admin", file: "src/app/admin/page.tsx", phase: 2, status: "planned", about: "Simple owner back office with today's summary and maintenance health." },
    { id: "perm.admin:access", type: "permission", label: "admin:access", area: "system", phase: 2, status: "planned", about: "Owner access to the admin panel." },
    { id: "table.user", type: "table", label: "user", area: "system", phase: 2, status: "planned", about: "Single people table for owner and customers." },
    { id: "table.audit_log", type: "table", label: "audit_log", area: "system", phase: 2, status: "planned", about: "Append-only log of owner actions." },
  ];
  const links = [
    ["page.home", "links", "page.sign-in"],
    ["page.sign-in", "links", "page.admin"],
    ["page.admin", "requires", "perm.admin:access"],
    ["page.admin", "reads", "table.user"],
  ];

  if (kind === "store") {
    nodes.push(
      { id: "page.item", type: "page", label: "Product page", area: "storefront", route: "/p/[slug]", parent: "page.home", file: "src/app/(site)/p/[slug]/page.tsx", phase: 2, status: "planned", about: "Product details, price and buy button." },
      { id: "page.checkout", type: "page", label: "Checkout", area: "storefront", route: "/checkout", parent: "page.item", file: "src/app/(site)/checkout/page.tsx", phase: 3, status: "planned", about: "Server-priced checkout and payment redirect." },
      { id: "page.account", type: "page", label: "My orders", area: "account", route: "/account", parent: "page.sign-in", file: "src/app/(account)/account/page.tsx", phase: 3, status: "planned", about: "Customer's own orders and downloads." },
      { id: "action.product.save", type: "action", label: "Save product", area: "admin", file: "src/modules/products/actions.ts", symbol: "saveProduct", phase: 2, status: "planned", about: "Create or edit a product." },
      { id: "action.order.checkout", type: "action", label: "Start checkout", area: "storefront", file: "src/modules/orders/actions.ts", symbol: "startCheckout", phase: 3, status: "planned", about: "Computes total on server from DB and creates payment session." },
      { id: "action.payment.webhook", type: "action", label: "Confirm payment webhook", area: "system", access: "system", verify: "Verify provider webhook signature and deduplicate via webhook_event(provider, event_id).", file: "src/app/api/webhooks/payments/route.ts", phase: 3, status: "planned", about: "Idempotently marks order paid and grants access." },
      { id: "perm.products:edit", type: "permission", label: "products:edit", area: "system", phase: 2, status: "planned", about: "Create and edit products." },
      { id: "table.product", type: "table", label: "product", area: "system", phase: 2, status: "planned", about: "Products with integer minor-unit prices." },
      { id: "table.order", type: "table", label: "order", area: "system", phase: 3, status: "planned", about: "Orders and payment status." },
      { id: "event.order.paid", type: "event", label: "order.paid", area: "system", phase: 3, status: "planned", about: "Emitted once when payment confirms." },
      { id: "email.order.confirmed", type: "email", label: "Order confirmation email", area: "system", phase: 3, status: "planned", about: "Receipt sent to customer." },
      { id: "service.payments", type: "service", label: "Payment provider", area: "system", phase: 3, status: "planned", about: "Stripe, bKash or SSLCommerz." },
    );
    links.push(
      ["page.home", "reads", "table.product"], ["page.item", "reads", "table.product"],
      ["page.item", "calls", "action.order.checkout"], ["page.checkout", "calls", "action.order.checkout"],
      ["page.account", "reads", "table.order"], ["page.admin", "calls", "action.product.save"],
      ["action.product.save", "requires", "perm.products:edit"], ["action.product.save", "writes", "table.product"], ["action.product.save", "writes", "table.audit_log"],
      ["action.order.checkout", "reads", "table.product"], ["action.order.checkout", "writes", "table.order"], ["action.order.checkout", "uses", "service.payments"],
      ["action.payment.webhook", "writes", "table.order"], ["action.payment.webhook", "emits", "event.order.paid"],
      ["event.order.paid", "triggers", "email.order.confirmed"],
    );
  } else if (kind === "saas") {
    nodes.push(
      { id: "page.app", type: "page", label: "App workspace", area: "account", route: "/app", parent: "page.sign-in", file: "src/app/(account)/app/page.tsx", phase: 2, status: "planned", about: "Authenticated product screen scoped to the signed-in customer." },
      { id: "page.billing", type: "page", label: "Billing & plan", area: "account", route: "/app/billing", parent: "page.app", file: "src/app/(account)/app/billing/page.tsx", phase: 3, status: "planned", about: "Upgrade, manage subscription and view invoices." },
      { id: "action.plan.subscribe", type: "action", label: "Subscribe to plan", area: "account", file: "src/modules/billing/actions.ts", symbol: "subscribeToPlan", phase: 3, status: "planned", about: "Creates a server-verified checkout session for the chosen plan." },
      { id: "action.billing.webhook", type: "action", label: "Sync subscription webhook", area: "system", access: "system", verify: "Verify Stripe webhook signature and deduplicate event_id.", file: "src/app/api/webhooks/billing/route.ts", phase: 3, status: "planned", about: "Updates subscription status and entitlements idempotently." },
      { id: "action.plan.manage", type: "action", label: "Manage plans", area: "admin", file: "src/modules/billing/admin-actions.ts", symbol: "savePlan", phase: 2, status: "planned", about: "Edit plans and server-enforced limits." },
      { id: "perm.billing:manage", type: "permission", label: "billing:manage", area: "system", phase: 2, status: "planned", about: "Manage plans and subscriptions." },
      { id: "table.subscription", type: "table", label: "subscription", area: "system", phase: 2, status: "planned", about: "Active plan, trial and renewal dates." },
      { id: "event.sub.active", type: "event", label: "subscription.activated", area: "system", phase: 3, status: "planned", about: "Fired when a subscription starts or renews." },
      { id: "email.welcome", type: "email", label: "Welcome & receipt email", area: "system", phase: 3, status: "planned", about: "Confirms active subscription." },
      { id: "service.payments", type: "service", label: "Stripe Billing", area: "system", phase: 3, status: "planned", about: "Handles recurring charges and billing portal." },
    );
    links.push(
      ["page.app", "reads", "table.subscription"], ["page.billing", "reads", "table.subscription"], ["page.billing", "calls", "action.plan.subscribe"],
      ["page.admin", "calls", "action.plan.manage"], ["action.plan.manage", "requires", "perm.billing:manage"], ["action.plan.manage", "writes", "table.audit_log"],
      ["action.plan.subscribe", "writes", "table.subscription"], ["action.plan.subscribe", "uses", "service.payments"],
      ["action.billing.webhook", "writes", "table.subscription"], ["action.billing.webhook", "emits", "event.sub.active"],
      ["event.sub.active", "triggers", "email.welcome"],
    );
  } else if (kind === "booking") {
    nodes.push(
      { id: "page.book", type: "page", label: "Book a slot", area: "storefront", route: "/book", parent: "page.home", file: "src/app/(site)/book/page.tsx", phase: 2, status: "planned", about: "Pick service, date and available UTC time slot." },
      { id: "page.account", type: "page", label: "My bookings", area: "account", route: "/account", parent: "page.sign-in", file: "src/app/(account)/account/page.tsx", phase: 2, status: "planned", about: "Upcoming bookings, reschedule and cancel." },
      { id: "action.booking.create", type: "action", label: "Create booking", area: "storefront", file: "src/modules/bookings/actions.ts", symbol: "createBooking", phase: 2, status: "planned", about: "Locks slot in Postgres (exclusion constraint) and creates booking." },
      { id: "action.booking.manage", type: "action", label: "Manage schedule", area: "admin", file: "src/modules/bookings/admin-actions.ts", symbol: "updateAvailability", phase: 2, status: "planned", about: "Update services and open hours." },
      { id: "action.payment.webhook", type: "action", label: "Confirm deposit webhook", area: "system", access: "system", verify: "Verify provider webhook signature and deduplicate event_id.", file: "src/app/api/webhooks/payments/route.ts", phase: 3, status: "planned", about: "Confirms booking deposit idempotently." },
      { id: "perm.bookings:manage", type: "permission", label: "bookings:manage", area: "system", phase: 2, status: "planned", about: "Manage services, hours and bookings." },
      { id: "table.booking", type: "table", label: "booking", area: "system", phase: 2, status: "planned", about: "Confirmed and pending bookings stored in UTC." },
      { id: "event.booking.confirmed", type: "event", label: "booking.confirmed", area: "system", phase: 3, status: "planned", about: "Emitted when a booking is confirmed." },
      { id: "email.booking.confirm", type: "email", label: "Booking confirmation email", area: "system", phase: 3, status: "planned", about: "Sends date, time and calendar invite." },
      { id: "service.payments", type: "service", label: "Payment provider", area: "system", phase: 3, status: "planned", about: "Optional deposit or full payment." },
    );
    links.push(
      ["page.book", "reads", "table.booking"], ["page.book", "calls", "action.booking.create"], ["page.account", "reads", "table.booking"],
      ["page.admin", "calls", "action.booking.manage"], ["action.booking.manage", "requires", "perm.bookings:manage"], ["action.booking.manage", "writes", "table.audit_log"],
      ["action.booking.create", "writes", "table.booking"], ["action.booking.create", "uses", "service.payments"],
      ["action.payment.webhook", "writes", "table.booking"], ["action.payment.webhook", "emits", "event.booking.confirmed"],
      ["event.booking.confirmed", "triggers", "email.booking.confirm"],
    );
  } else {
    nodes.push(
      { id: "page.contact", type: "page", label: "Contact / quote", area: "storefront", route: "/contact", parent: "page.home", file: "src/app/(site)/contact/page.tsx", phase: 2, status: "planned", about: "Rate-limited inquiry form that lands in the owner inbox." },
      { id: "action.lead.submit", type: "action", label: "Submit inquiry", area: "storefront", file: "src/modules/leads/actions.ts", symbol: "submitInquiry", phase: 2, status: "planned", about: "Validates inquiry with Zod, rate-limits, and notifies owner." },
      { id: "action.content.save", type: "action", label: "Save page or post", area: "admin", file: "src/modules/content/actions.ts", symbol: "saveContent", phase: 2, status: "planned", about: "Edit site copy and publish posts." },
      { id: "perm.content:edit", type: "permission", label: "content:edit", area: "system", phase: 2, status: "planned", about: "Edit and publish site content." },
      { id: "table.post", type: "table", label: "post", area: "system", phase: 2, status: "planned", about: "Editable pages, case studies and posts." },
      { id: "table.lead", type: "table", label: "lead", area: "system", phase: 2, status: "planned", about: "Customer inquiries and quote requests." },
      { id: "event.lead.created", type: "event", label: "lead.created", area: "system", phase: 3, status: "planned", about: "Emitted when a visitor submits an inquiry." },
      { id: "email.lead.notify", type: "email", label: "Owner lead alert email", area: "system", phase: 3, status: "planned", about: "Emails the owner when a new lead arrives." },
    );
    links.push(
      ["page.home", "reads", "table.post"], ["page.contact", "calls", "action.lead.submit"],
      ["page.admin", "reads", "table.lead"], ["page.admin", "calls", "action.content.save"],
      ["action.content.save", "requires", "perm.content:edit"], ["action.content.save", "writes", "table.post"], ["action.content.save", "writes", "table.audit_log"],
      ["action.lead.submit", "writes", "table.lead"], ["action.lead.submit", "emits", "event.lead.created"],
      ["event.lead.created", "triggers", "email.lead.notify"],
    );
  }

  for (const n of nodes) n.phase = phaseForLevel(track, n);
  const bp = {
    nomsmin_blueprint: 1,
    site: name,
    track,
    updated: new Date().toISOString().slice(0, 10),
    description: description || `${name}: ${info.label} (${kind}) starter blueprint. Move up a level anytime without a rewrite.`,
    brand,
    nodes,
    links,
  };
  const outPath = path.join(projectDir, "docs", "nomsmin", "blueprint.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(bp, null, 2) + "\n");
  return { outPath, bp };
}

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
  const info = trackInfo(bp.meta.track);
  const cfg = PHASE_REFS_BY_TRACK[info.track][phase] || { refs: [], companions: [] };
  const inPhase = bp.nodes.filter((n) => n.phase === phase);
  const phaseFiles = [...new Set(inPhase.map((n) => n.file).filter(Boolean))];
  const docsDir = exists(path.join(projectDir, "docs", "nomsmin")) ? "docs/nomsmin" : "docs/nodmin";
  const memFiles = ["session-brief.md", "decisions.md", "progress.md", "lessons.md", "incidents.json"]
    .filter((f) => exists(path.join(projectDir, docsDir, f)))
    .map((f) => `${docsDir}/${f}`);
  const hasGraph = exists(path.join(projectDir, "graphify-out"));

  const L = [
    `# Token-budget context for Phase ${phase}: ${phasesList[phase]} (${bp.meta.site} · ${info.label})`,
    "",
    "Load **only** the files/sections below so you stay fast and accurate without burning context:",
    "",
    "## 1. Nomsmin references to read",
    ...cfg.refs.map((r) => `- \`references/${r}\``),
    ...(cfg.refs.some((r) => r.startsWith("motion.md")) ? [`- Motion level for this site: **${motionLevel(bp)}** (\`brand.motion.level\`; build only what this level lists in \`motion.md\`)`] : []),
    "",
    "## 2. Project memory to read",
    ...(memFiles.length ? memFiles.map((f) => `- \`${f}\``) : [`- \`${docsDir}/decisions.md\` and \`${docsDir}/progress.md\` (create in Phase 0)`]),
    ...(hasGraph ? ["- `graphify-out/GRAPH_REPORT.md` (query with Graphify instead of grepping whole repo)"] : ["- No Graphify graph yet; use `blueprint.mjs impact <project> <node-id>` before editing shared nodes"]),
    "",
    "## 3. Companion skills to consult (optional, never a blocker)",
    ...cfg.companions.map((c) => `- ${c}`),
    "",
    `## 4. Blueprint files owned by Phase ${phase} (${phaseFiles.length} file${phaseFiles.length === 1 ? "" : "s"})`,
    ...(phaseFiles.length ? phaseFiles.map((f) => `- \`${f}\``) : ["- (none assigned yet; run `blueprint.mjs slice` to inspect)"]),
    "",
    "## 5. Pre-edit & post-edit commands",
    `- Before editing a shared node: \`node <skill-dir>/scripts/blueprint.mjs impact <project> <node-id>\``,
    `- After building Phase ${phase}: \`node <skill-dir>/scripts/blueprint.mjs drift <project>\` then \`blueprint.mjs check <project> --update\``,
  ];
  return L.join("\n");
}

// ---------- 3. Coding Brain: session-brief (instant handoff capsule) ----------
export function renderSessionBrief(bp, projectDir, docsDir, incidents, phasesList) {
  const info = trackInfo(bp.meta.track);
  const maxPhase = info.maxPhase;
  const counts = { tested: 0, built: 0, building: 0, planned: 0 };
  for (const n of bp.nodes) counts[n.status] = (counts[n.status] || 0) + 1;
  const total = bp.nodes.length || 1;
  const donePct = Math.round(((counts.built + counts.tested) / total) * 100);
  let activePhase = 0;
  for (let p = 0; p <= maxPhase; p++) {
    const items = bp.nodes.filter((n) => n.phase === p);
    if (items.some((n) => n.status === "building" || n.status === "planned")) { activePhase = p; break; }
    if (items.length) activePhase = Math.min(p + 1, maxPhase);
  }
  const openInc = incidents.filter((i) => i.status !== "fixed");
  const lessonsPath = path.join(docsDir, "lessons.md");
  const lessonsText = readText(lessonsPath) || "";
  const recentLessons = lessonsText.split(/\r?\n/).filter((l) => l.startsWith("- ")).slice(-5);

  const L = [
    `# Session Brief: ${bp.meta.site}`,
    `generated: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
    "",
    `- **Level:** ${info.summary}`,
    `- **Progress:** ${donePct}% built (${counts.tested} tested · ${counts.built} built · ${counts.building} building · ${counts.planned} planned of ${bp.nodes.length})`,
    `- **Active phase:** Phase ${activePhase} (${phasesList[activePhase]})`,
    `- **Open incidents:** ${openInc.length}${openInc.length ? ` (${openInc.slice(0, 3).map((i) => `${i.id}: ${i.summary}`).join("; ")})` : " (system healthy)"}`,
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
    ...thinViolations.map((f) => `  - \`${f}\` imports DB directly; move queries into \`src/modules/*/queries.ts\``),
    `- Schema tables vs blueprint: ${unmappedTables.length ? `! ${unmappedTables.length} table(s) in code not on map (${unmappedTables.join(", ")})` : "✓ in sync"}`,
    `- Module action files vs blueprint: ${unmappedModuleFiles.length ? `! ${unmappedModuleFiles.length} unmapped action file(s)` : "✓ in sync"}`,
    ...unmappedModuleFiles.map((f) => `  - \`${f}\``),
    `- Open high/critical maintenance incidents: ${openCriticalHigh.length ? `✗ ${openCriticalHigh.length} open` : "✓ none"}`,
    ...openCriticalHigh.map((i) => `  - **${i.id}** (${i.severity}): ${i.summary}`),
  ];
  return { text: L.join("\n"), report, hasErrors };
}

// ---------- 5. Deterministic Scaffolder ----------
const MOTION_LEVELS = ["basic", "intermediate", "advanced"];
export function motionLevel(bp) {
  const l = bp.meta.brand?.motion?.level;
  return MOTION_LEVELS.includes(l) ? l : normaliseTrack(bp.meta.track);
}

const MOTION_CSS = (site, level) => [
  `/* Generated by Nomsmin for ${site}. Motion utilities (level: ${level}), built only from the tokens in theme.css.`,
  "   Import right after theme.css in layout.tsx. See references/motion.md. Everything here calms down under reduced motion. */",
  "",
  "@media (prefers-reduced-motion: no-preference) {",
  "  html { scroll-behavior: smooth; }",
  "}",
  "",
  "/* Hero and first-screen entrance: className=\"enter\" style={{ \"--i\": 0 }} (then 1, 2, 3 in reading order). Not on the main hero image. */",
  "@keyframes nm-enter {",
  "  from { opacity: 0; transform: translateY(var(--enter-distance)); filter: blur(var(--enter-blur)); }",
  "}",
  ".enter { animation: nm-enter var(--duration-enter) var(--ease-out) both; animation-delay: calc(var(--i, 0) * var(--stagger)); }",
  "",
  "/* Scroll reveal, driven by <Reveal effect=\"...\"> in src/components/motion/reveal.tsx. Content is visible unless JS has hidden it below the fold.",
  "   Mix at least three effects per page (references/motion.md, Scroll reveal library): rise, scale, slide, tilt, zoom, colour. */",
  "[data-reveal] {",
  "  transition: opacity 600ms var(--ease-out), transform 700ms var(--ease-out), filter 600ms var(--ease-out);",
  "  transition-delay: calc(var(--i, 0) * var(--stagger));",
  "}",
  "[data-reveal=\"hidden\"] { opacity: 0; transform: translateY(32px); filter: blur(8px); }                          /* rise (default) */",
  "[data-reveal=\"hidden\"][data-effect=\"scale\"] { transform: translateY(24px) scale(0.85); filter: none; }        /* pop up from small */",
  "[data-reveal=\"hidden\"][data-effect=\"slide\"] { transform: translateX(-48px); filter: none; }                  /* slide in from the left */",
  "[data-reveal=\"hidden\"][data-effect=\"tilt\"] { transform: perspective(1200px) translateY(80px) rotateX(20deg); filter: none; } /* cards tilting up */",
  "[data-reveal=\"hidden\"][data-effect=\"zoom\"] { opacity: 1; transform: scale(1.08); filter: none; }             /* images settling: wrap with overflow: hidden */",
  "[data-reveal=\"hidden\"][data-effect=\"colour\"] { opacity: 0.5; transform: none; filter: grayscale(1); }      /* photos from grey to colour */",
  "[data-reveal][data-effect=\"tilt\"] { transform-origin: 50% 100%; }",
  "",
  "/* Hover library (references/motion.md). All of these only run on devices that really hover. */",
  "/* Text roll: <span class=\"roll\"><span data-text=\"Book a session\">Book a session</span></span> inside a button or link. */",
  ".roll { display: inline-block; overflow: hidden; vertical-align: top; line-height: 1.2; }",
  ".roll > span { display: inline-block; position: relative; transition: transform 450ms var(--ease-out); }",
  ".roll > span::after { content: attr(data-text); content: attr(data-text) / \"\"; position: absolute; left: 0; top: 100%; }",
  "/* Arrow chip: <span class=\"chip-arrow\"><svg .../></span> inside a button; the arrow leaves right and comes back from the left. */",
  ".chip-arrow { display: inline-grid; place-items: center; overflow: hidden; transition: background-color var(--duration-normal) var(--ease-out), color var(--duration-normal) var(--ease-out); }",
  "@keyframes nm-arrow { 0% { transform: none; } 45% { transform: translateX(130%); } 46% { transform: translateX(-130%); } 100% { transform: none; } }",
  "/* Fill: the button's background wipes in from the left in the colour set by --fill (default: the accent). */",
  ".fill { position: relative; isolation: isolate; overflow: hidden; }",
  ".fill::before { content: \"\"; position: absolute; inset: 0; z-index: -1; background: var(--fill, var(--accent)); transform: scaleX(0); transform-origin: right; transition: transform 450ms var(--ease-out); }",
  "/* Underline that grows from the left, for text links */",
  ".link-grow { background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size 350ms var(--ease-out), color var(--duration-fast) var(--ease-out); }",
  "/* Image zoom inside a card or gallery item (the wrapper hides the overflow) */",
  ".zoom { overflow: hidden; }",
  ".zoom img { transition: transform 700ms var(--ease-out); }",
  "/* Rows in an editorial list slide a little and take the accent */",
  ".row-hover { transition: padding var(--duration-normal) var(--ease-out), color var(--duration-normal) var(--ease-out), background-color var(--duration-normal) var(--ease-out); }",
  "",
  "/* Press feedback for buttons and clickable cards */",
  ".press { transition: transform var(--duration-fast) var(--ease-out), background-color var(--duration-fast) var(--ease-out), color var(--duration-fast) var(--ease-out), box-shadow var(--duration-fast) var(--ease-out); }",
  ".press:active { transform: scale(var(--press-scale)); transition-duration: var(--duration-instant); }",
  "",
  "/* Hover lift for clickable cards, only on devices that really hover */",
  "@media (hover: hover) and (pointer: fine) {",
  "  .lift { transition: transform var(--duration-normal) var(--ease-out), box-shadow var(--duration-normal) var(--ease-out); }",
  "  .lift:hover { transform: translateY(-2px); box-shadow: var(--shadow-2); }",
  "  :hover > .roll > span, .roll:hover > span { transform: translateY(-100%); }",
  "  :hover > .chip-arrow, .chip-arrow:hover { background-color: var(--accent); color: var(--accent-contrast); }",
  "  :hover > .chip-arrow svg { animation: nm-arrow 500ms var(--ease-out); }",
  "  .fill:hover::before { transform: scaleX(1); transform-origin: left; }",
  "  .link-grow:hover { background-size: 100% 1px; }",
  "  .zoom:hover img { transform: scale(1.06); }",
  "  .row-hover:hover { padding-left: var(--space-3); color: var(--accent); }",
  "}",
  "",
  "@media (prefers-reduced-motion: reduce) {",
  "  .enter { animation: none; }",
  "  [data-reveal] { transition: none; }",
  "  .lift:hover, .zoom:hover img { transform: none; }",
  "  :hover > .roll > span, .roll:hover > span { transform: none; }",
  "  :hover > .chip-arrow svg { animation: none; }",
  "}",
  "",
].join("\n");

const REVEAL_TSX = (site) => [
  `// Generated by Nomsmin for ${site}. Reveals its content once, as it scrolls into view (references/motion.md, Basic level).`,
  "// Content that is already on screen, or seen without JavaScript, never hides. Styles live in src/styles/motion.css.",
  '"use client";',
  "",
  'import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";',
  "",
  "// effect: rise (default) | scale | slide | tilt | zoom | colour. Mix at least three on a page; never the same one three sections in a row.",
  'type Effect = "rise" | "scale" | "slide" | "tilt" | "zoom" | "colour";',
  "",
  "export function Reveal({ children, index = 0, effect = \"rise\", className }: { children: ReactNode; index?: number; effect?: Effect; className?: string }) {",
  "  const ref = useRef<HTMLDivElement>(null);",
  '  const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");',
  "",
  "  useEffect(() => {",
  "    const el = ref.current;",
  '    if (!el || !("IntersectionObserver" in window)) return;',
  '    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;',
  "    const box = el.getBoundingClientRect();",
  "    if (box.top < window.innerHeight && box.bottom > 0) return; // already on screen: leave it alone",
  '    setState("hidden");',
  "    const io = new IntersectionObserver(",
  "      ([entry]) => {",
  '        if (entry.isIntersecting) { setState("shown"); io.disconnect(); }',
  "      },",
  '      { rootMargin: "0px 0px -10% 0px" },',
  "    );",
  "    io.observe(el);",
  "    return () => io.disconnect();",
  "  }, []);",
  "",
  "  return (",
  '    <div ref={ref} data-reveal={state} data-effect={effect} className={className} style={{ "--i": index } as CSSProperties}>',
  "      {children}",
  "    </div>",
  "  );",
  "}",
  "",
].join("\n");

const MOTION_TS = (site, level) => [
  `// Generated by Nomsmin for ${site}. Spring presets for the \`motion\` package (level: ${level}). See references/motion.md.`,
  "// Use these by name instead of inventing numbers per component. Install with: npm i motion",
  "// Wrap the app in <MotionConfig reducedMotion=\"user\"> so reduced motion is respected everywhere.",
  "",
  "export const spring = {",
  "  /** Toggles, tab indicators, chips, counters: quick, settles almost without overshoot. */",
  '  snappy: { type: "spring", stiffness: 400, damping: 32 },',
  "  /** Panels, cards, layout changes, shared elements, list reorders: calm, no visible overshoot. */",
  '  smooth: { type: "spring", stiffness: 280, damping: 26, mass: 0.8 },',
  "  /** Storefront delight only (cart count, wishlist heart, success tick). Never in the admin or app work screens. */",
  '  pop: { type: "spring", stiffness: 500, damping: 20 },',
  "  /** Sheets and drawers: firm slide, no bounce. */",
  '  sheet: { type: "spring", duration: 0.4, bounce: 0 },',
  "} as const;",
  "",
  "/** The standard way content enters and leaves: fade, a short rise and a soft blur that clears. */",
  "export const enter = {",
  '  initial: { opacity: 0, y: 8, filter: "blur(4px)" },',
  '  animate: { opacity: 1, y: 0, filter: "blur(0px)" },',
  '  exit: { opacity: 0, y: 4, filter: "blur(2px)", transition: { duration: 0.15 } },',
  "  transition: { duration: 0.4, ease: [0.23, 1, 0.32, 1] },",
  "} as const;",
  "",
  "/** Delay between items appearing in a row (first load only, never when filtering or paging). */",
  "export const stagger = 0.04;",
  "",
].join("\n");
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
    { rel: "src/styles/motion.css", content: MOTION_CSS(bp.meta.site, motionLevel(bp)) },
    { rel: "src/components/motion/reveal.tsx", content: REVEAL_TSX(bp.meta.site) },
    ...(motionLevel(bp) === "basic" ? [] : [{ rel: "src/lib/motion.ts", content: MOTION_TS(bp.meta.site, motionLevel(bp)) }]),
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
        "  who: string;        // role + masked id, e.g. 'Customer usr_8f2a' or 'Moderator usr_3c91' (never names, emails, passwords or tokens)",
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
    {
      rel: "src/app/page.tsx",
      content: [
        `// Starter branded first screen generated by Nomsmin for ${bp.meta.site}.`,
        "// Uses only tokens from src/styles/theme.css, with zero raw colour literals, and the motion utilities in src/styles/motion.css.",
        'import type React from "react";',
        'import Link from "next/link";',
        "",
        "export default function HomePage() {",
        "  return (",
        '    <main className="min-h-dvh bg-bg text-text flex flex-col">',
        "      <header>",
        '        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 md:px-10">',
        `          <span className="type-h3">${bp.meta.site.replace(/</g, "&lt;")}</span>`,
        '          <nav className="flex items-center gap-6 text-sm">',
        '            <Link href="/sign-in" className="link-grow text-text-muted transition-colors hover:text-text">Sign in</Link>',
        '            <Link href="/admin" className="press rounded-md bg-primary px-4 py-2 font-medium text-primary-contrast"><span className="roll"><span data-text="Admin">Admin</span></span></Link>',
        "          </nav>",
        "        </div>",
        "      </header>",
        '      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-8 px-6 py-24 md:px-10">',
        "        {/* Two-tone headline (visual-design.md): the name in full colour, a short promise muted. Replace both with the real words. */}",
        `        <h1 className="type-display max-w-4xl text-balance enter" style={{ "--i": 0 } as React.CSSProperties}>${bp.meta.site.replace(/</g, "&lt;")}<br /><span className="text-text-muted">Your promise, in four words.</span></h1>`,
        `        <p className="type-body1 max-w-xl text-pretty text-text-muted enter" style={{ "--i": 1 } as React.CSSProperties}>${(bp.meta.brand?.tagline || "Replace this line with what you offer and who it is for, in one plain sentence.").replace(/</g, "&lt;")}</p>`,
        '        <div className="flex flex-wrap items-center gap-6 enter" style={{ "--i": 2 } as React.CSSProperties}>',
        "          {/* Primary: text roll plus an arrow chip (motion.md, Hover library). */}",
        '          <Link href="/sign-in" className="press inline-flex items-center gap-3 rounded-md bg-primary py-2 pl-5 pr-2 font-semibold text-primary-contrast">',
        '            <span className="roll"><span data-text="Get started">Get started</span></span>',
        '            <span className="chip-arrow size-8 rounded-sm bg-bg text-text" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" /></svg></span>',
        "          </Link>",
        '          <Link href="/admin" className="link-grow font-medium text-text">Open admin →</Link>',
        "        </div>",
        "      </section>",
        "    </main>",
        "  );",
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
    "",
    `Motion level: **${motionLevel(bp)}** (references/motion.md). Import \`src/styles/motion.css\` in \`layout.tsx\` right after \`theme.css\`${motionLevel(bp) === "basic" ? "." : ", and install the animation library: \`npm i motion\`."}`,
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
// Feature tests: one happy-path test per page and per non-system action, so "it works" is proven,
// not only "it's safe". Ids are `feature.<node-id>`; ingest with `ingest-results --kind features`.
export function renderFeatureTests(bp) {
  const q = (s) => String(s || "").replace(/"/g, "'");
  const pages = bp.nodes.filter((n) => n.type === "page");
  const actions = bp.nodes.filter((n) => n.type === "action" && n.access !== "system");
  const who = (n) => (n.access === "staff" ? "a staff member with the right permission" : n.access === "user" ? "a signed-in customer" : "a visitor");
  const L = [
    `// Generated by Nomsmin from docs/nomsmin/blueprint.json (${bp.meta.site}): feature tests.`,
    "// One happy-path test per page and action. Replace each expect.fail with the real steps",
    "// (Playwright for pages, Vitest calling the server action for actions), then run with a JSON",
    "// reporter and record the results: blueprint.mjs ingest-results <project> <report.json> --kind features",
    "",
    'import { describe, it, expect } from "vitest";',
    "",
    `describe("Nomsmin feature tests: ${q(bp.meta.site)}", () => {`,
    '  describe("pages", () => {',
    ...pages.map((n) => `    it("[feature.${n.id}] ${q(n.label)} opens for ${who(n)}${n.route ? ` at ${q(n.route)}` : ""}", async () => {\n      // Phase ${n.phase ?? "?"} · ${n.file || "file not planned yet"}\n      expect.fail("Open the page, check the main content shows and nothing errors");\n    });`),
    "  });",
    "",
    '  describe("actions", () => {',
    ...actions.map((n) => `    it("[feature.${n.id}] ${q(n.label)} works for ${who(n)}", async () => {\n      // ${q(n.about || "")}${n.file ? ` · ${n.file}` : ""}\n      expect.fail("Call it with valid input, then check what it changed (database, email, event)");\n    });`),
    "  });",
    "});",
    "",
  ];
  return L.join("\n");
}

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

export function ingestTestResults(projectDir, docsDir, reportFile, { targetUrl = "", kind = "" } = {}) {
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

  // The same id can appear more than once in one report (retries, several specs): a fail wins over a pass, a pass over todo.
  const rank = { fail: 0, pass: 1, todo: 2 };
  const fresh = new Map();
  for (const c of checks) {
    const prev = fresh.get(c.id);
    if (!prev || rank[c.status] < rank[prev.status]) fresh.set(c.id, c);
  }

  // Feature tests (ids `feature.*`, from `scaffold-tests --kind features`) go to test-results.json;
  // attack tests go to security-results.json. With no --kind, a report whose ids are all feature.* counts as features.
  const isFeatures = kind ? kind === "features" : fresh.size > 0 && [...fresh.keys()].every((id) => id.startsWith("feature."));
  if (isFeatures) for (const c of fresh.values()) { c.category = c.id.startsWith("feature.integration.") ? "integration" : c.id.startsWith("feature.ai.") ? "ai-box" : "feature"; c.severity = c.category === "ai-box" ? "high" : "medium"; }

  // Merge into the existing file instead of replacing it, so manual checks (gitleaks, header checks)
  // and risks the owner signed off (`accepted`, with `accepted_by`) are never lost.
  // A test that ran (pass or fail) replaces the old entry with the same id; a skipped test (todo) never
  // overwrites an earlier result.
  const outPath = path.join(docsDir, isFeatures ? "test-results.json" : "security-results.json");
  const existing = readJson(outPath);
  const merged = new Map();
  for (const c of Array.isArray(existing?.checks) ? existing.checks : []) if (c && c.id) merged.set(c.id, c);
  const keptIds = new Set(merged.keys());
  for (const c of fresh.values()) {
    const prev = merged.get(c.id);
    if (prev && c.status === "todo") continue;
    keptIds.delete(c.id);
    merged.set(c.id, prev && prev.status === "accepted" && c.status === "fail"
      ? { ...c, note: `Was an accepted risk (signed off by ${prev.accepted_by || "the owner"}), but the test now fails: review it again.` }
      : c);
  }
  const kept = keptIds.size;

  const out = {
    tool: Array.isArray(rawReport.testResults) ? "vitest (ingested by Nomsmin)" : "playwright (ingested by Nomsmin)",
    target: targetUrl || existing?.target || "staging",
    ran_at: new Date().toISOString(),
    commit: gitSha,
    source_report: path.basename(reportFile),
    checks: [...merged.values()],
  };
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  const ingested = [...fresh.values()];
  const passed = ingested.filter((c) => c.status === "pass").length;
  const failed = ingested.filter((c) => c.status === "fail").length;
  return { outPath, total: ingested.length, passed, failed, kept, gitSha, kind: isFeatures ? "features" : "security" };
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
export function runReleaseGate(bp, v, projectDir, docsDir, driftResult, { certified = false, launch = false, extraFailures = [] } = {}) {
  const failures = [...extraFailures];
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
      : ["✓ **GATE PASSED**: blueprint valid, permissions checked, no thin-page DB leaks, no raw colours outside theme.css, no open high/critical incidents, speed budgets and feature tests OK" + (certified ? ", security certificate valid" : "") + (launch ? ", launch evidence recorded." : ".")]),
  ];
  return { ok: failures.length === 0, text: L.join("\n"), failures };
}
