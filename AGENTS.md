# AGENTS.md

Instructions for any coding agent working on the Nodmin repository itself (not on a site built with Nodmin).

## What this repo is
An agent skill. The product is the folder `skills/nodmin/`: `SKILL.md`, `references/`, `scripts/`, `assets/` and `evals/`. Everything else (installer, README, examples, CI) supports it.

## Rules
1. **Agent-neutral.** The skill must work in Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Pi, Hermes, Grok Build, Kimi Code, OpenClaw and Copilot. Don't name one agent's tools in `SKILL.md` or the references (no "use the AskUserQuestion tool"). Say what to do, and mention per-agent differences only where unavoidable (`/nodmin` vs `$nodmin`).
2. **Scripts are Node 18+ with zero dependencies.** Every Nodmin user builds Next.js, so they have Node; nothing else may be assumed. No `npm install`, no Python.
3. **SKILL.md stays short.** It holds what the skill does, the setup questions, the build order, the safety rules and the conflict precedence. Long lists go in `references/`, loaded only in their phase.
4. **Safety rules are the floor.** A change may never weaken the ten safety rules in `SKILL.md` without an explicit discussion in the PR.
5. **Plain words.** The skill's users are vibe coders and designers. Instructions explain *why*, and user-facing text avoids jargon.
6. **Version every change.** Bump `metadata.version` in `SKILL.md`, `package.json` and `.claude-plugin/*.json` together, and add a `CHANGELOG.md` entry in `skills/nodmin/`. Mark entries that should be offered to sites built with an older version as *applies to existing sites*.

## Checks to run before finishing
```bash
for f in skills/nodmin/scripts/*.mjs install.mjs; do node --check "$f"; done
node skills/nodmin/scripts/blueprint.mjs validate skills/nodmin/assets/blueprint-example.json
node skills/nodmin/scripts/blueprint.mjs render examples/rupa-silver
node skills/nodmin/scripts/blueprint.mjs render skills/nodmin/assets/blueprint-example.json --html-file docs/demo/index.html
node skills/nodmin/scripts/blueprint.mjs tests skills/nodmin/assets/blueprint-example.json
node skills/nodmin/scripts/scan-project.mjs skills/nodmin/evals/existing-site-gap-report/files/project --md
node install.mjs --dry-run   # (also run `node install.mjs --all --dry-run`)
```
If you changed behaviour, run the test cases in `skills/nodmin/evals/` (`claude plugin eval`, or by hand with and without the skill) and compare.

## Layout
```
skills/nodmin/          the skill (this is what gets installed)
examples/rupa-silver/   example project: blueprint.json + rendered blueprint.html/.md
install.mjs             cross-agent installer
docs/                   GitHub Pages site: index.html (landing), demo/ (live blueprint), assets/ (README images)
.claude-plugin/         Claude Code plugin marketplace manifest
.github/                CI, issue and PR templates
```
