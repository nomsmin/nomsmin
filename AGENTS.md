# AGENTS.md

Instructions for any coding agent working on the Nomsmin repository itself (not on a site built with Nomsmin).

## What this repo is
An agent skill. The product is the folder `skills/nomsmin/`: `SKILL.md`, `references/`, `scripts/`, `assets/` and `evals/`. Everything else (installer, README, examples, CI) supports it.

## Rules
1. **Agent-neutral.** The skill must work in Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Pi, Hermes, Grok Build, Kimi Code, OpenClaw and Copilot. Don't name one agent's tools in `SKILL.md` or the references (no "use the AskUserQuestion tool"). Say what to do, and mention per-agent differences only where unavoidable (`/nomsmin` vs `$nomsmin`).
2. **Scripts are Node 18+ with zero dependencies.** Every Nomsmin user builds Next.js, so they have Node; nothing else may be assumed. No `npm install`, no Python.
3. **SKILL.md stays short.** It holds what the skill does, the setup questions, the build order, the safety rules and the conflict precedence. Long lists go in `references/`, loaded only in their phase.
4. **Safety rules are the floor.** A change may never weaken the safety rules in `SKILL.md` without an explicit discussion in the PR.
5. **Plain words.** The skill's users are vibe coders and designers. Instructions explain *why*, and user-facing text avoids jargon.
6. **Version every change.** Bump `metadata.version` in `SKILL.md`, `package.json`, `.claude-plugin/*.json`, `.codex-plugin/plugin.json`, `.cursor-plugin/plugin.json`, `.kimi-plugin/plugin.json` and `gemini-extension.json` together (CI checks they match), and add a `CHANGELOG.md` entry in `skills/nomsmin/`. Mark entries that should be offered to sites built with an older version as *applies to existing sites*.

## Checks to run before finishing
```bash
for f in skills/nomsmin/scripts/*.mjs install.mjs; do node --check "$f"; done
node skills/nomsmin/scripts/blueprint.mjs validate skills/nomsmin/assets/blueprint-example.json
node skills/nomsmin/scripts/blueprint.mjs render examples/atishop
node skills/nomsmin/scripts/blueprint.mjs render examples/atishop --html-file docs/demo/index.html
node skills/nomsmin/scripts/blueprint.mjs tests skills/nomsmin/assets/blueprint-example.json
node skills/nomsmin/scripts/scan-project.mjs skills/nomsmin/evals/existing-site-gap-report/files/project --md
node skills/nomsmin/scripts/screenshot.mjs --help
node skills/nomsmin/scripts/styles.mjs validate
node skills/nomsmin/scripts/styles.mjs gallery --out docs/styles/index.html
node skills/nomsmin/scripts/blueprint.mjs ai-tools examples/atishop
node install.mjs --dry-run   # (also run `node install.mjs --all --dry-run`)
```
If you changed behaviour, run the test cases in `skills/nomsmin/evals/` (`claude plugin eval`, or by hand with and without the skill) and compare.

## Layout
```
skills/nomsmin/          the skill (this is what gets installed); styles/ is the design style library
examples/atishop/       example project: blueprint.json + rendered blueprint.html/.md
install.mjs             cross-agent installer
docs/                   GitHub Pages site: index.html (landing), demo/ (live blueprint), assets/ (README images); features.md, install.md, faq.md (detail linked from the README)
.claude-plugin/         Claude Code plugin + marketplace (GitHub Copilot CLI reads these too)
.codex-plugin/          Codex plugin manifest (.agents/plugins/marketplace.json is its marketplace)
.cursor-plugin/         Cursor plugin manifest
.kimi-plugin/           Kimi Code plugin manifest
gemini-extension.json   Gemini CLI extension manifest (package.json "pi" key is the Pi package)
.github/                CI, issue and PR templates
```
