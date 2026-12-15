# Install

[Back to the README](../README.md)

## Just ask your agent

> Install the Nomsmin skill from https://github.com/nomsmin/nomsmin

## One command, every agent on your machine

```bash
npx nomsmin
```

## Any agent, with the skills CLI

```bash
npx skills add nomsmin/nomsmin -g
```

## As a plugin in your agent

Nomsmin ships a native plugin for each agent that has a plugin system. They all load the same skill, so pick whichever fits how you work.

| Agent | Install |
|---|---|
| Claude Code | `/plugin marketplace add nomsmin/nomsmin` then `/plugin install nomsmin@nomsmin` |
| Codex | `codex plugin marketplace add nomsmin/nomsmin`, then open `/plugins` in Codex and install Nomsmin |
| GitHub Copilot CLI | `copilot plugin install nomsmin/nomsmin` |
| Gemini CLI | `gemini extensions install https://github.com/nomsmin/nomsmin` |
| Kimi Code | `/plugins install https://github.com/nomsmin/nomsmin` |
| Pi | `pi install npm:nomsmin` |
| Cursor | `npx nomsmin` for now. The Cursor plugin file is in the repo and waiting for marketplace review; once listed it will be `/add-plugin nomsmin` |
| OpenCode, Hermes, Grok Build, OpenClaw | No plugin system for skills yet: use `npx nomsmin`, which copies the skill into their skill folders |

Plugins update through each agent's own update command. `npx nomsmin` updates every agent at once.

## Installer script

```bash
git clone https://github.com/nomsmin/nomsmin && cd nomsmin
node install.mjs              # every detected agent
node install.mjs --dry-run    # see where it would go
node install.mjs --agents=claude-code,cursor
node install.mjs --project    # only this project
node install.mjs --with-companions                 # also install the recommended companions
node install.mjs --with-companions=ponytail,rea    # only the companions you name
node install.mjs --no-companions                   # don't ask about companions
```

Restart your agent, then describe your site, or call it directly: `/nomsmin` in Claude Code, `$nomsmin` in Codex, or "use nomsmin" anywhere.

## Works with

Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Copilot CLI, Pi, Hermes, Grok Build, Kimi Code, OpenClaw, and any agent that reads Agent Skills.

## Recommended companions

Optional. Nomsmin detects them and decides who owns what.

`npx nomsmin` (and `node install.mjs`) offers to install them right after Nomsmin itself. It asks first, because they're third-party skills, and it ticks a safe set that doesn't overlap: Impeccable, Emil Kowalski's skills, Ponytail and REA, plus Graphify when your computer has [uv](https://docs.astral.sh/uv/) (Graphify needs it). Stageshow is offered unticked; pick it by number. UI UX Pro Max isn't offered any more, because it fights Impeccable over the design; install it by hand only if you want it instead of Impeccable. If one fails to install, Nomsmin stays installed and the installer tells you what it skipped. Without a terminal to ask in (CI, scripts), it installs no companions unless you pass `--with-companions`, and prints the commands instead.

| Skill | What it adds | Install |
| --- | --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable) | Design direction, polish and critique | `npx impeccable install` |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills) | Motion, interaction feel and UI library picks | `npx skills add emilkowalski/skills` |
| [Ponytail](https://github.com/DietrichGebert/ponytail) | "Write less code" discipline | `npx skills add DietrichGebert/ponytail -s ponytail ponytail-review` |
| [REA](https://github.com/morluto/rea) | Powers rebuild mode for sites you own | `npx skills add morluto/rea -s reverse-engineer-anything` |
| [Graphify](https://github.com/Graphify-Labs/graphify) | A knowledge graph of your codebase and blueprint (needs `uv`) | `uv tool install graphifyy && graphify install` |

EGM is installed through its own Claude Code plugin marketplace, and Taste Skill is a backup for Impeccable, so the installer doesn't offer either.

## Development

```bash
node skills/nomsmin/scripts/blueprint.mjs validate skills/nomsmin/assets/blueprint-example.json
node skills/nomsmin/scripts/blueprint.mjs render examples/atishop
node skills/nomsmin/scripts/scan-project.mjs skills/nomsmin/evals/existing-site-gap-report/files/project --md
node skills/nomsmin/scripts/check-companions.mjs --md
cd skills/nomsmin && claude plugin eval . --allow-tools Write,Edit,Bash --scaffold   # test cases (billed runs)
```

See [AGENTS.md](../AGENTS.md) for repo rules.
