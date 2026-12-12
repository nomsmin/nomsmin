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

## Claude Code plugin

```
/plugin marketplace add nomsmin/nomsmin
/plugin install nomsmin@nomsmin
```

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

`npx nomsmin` (and `node install.mjs`) offers to install them right after Nomsmin itself. It asks first, because they're third-party skills, and it ticks a safe set that doesn't overlap: Impeccable, Emil Kowalski's skills, Ponytail and REA. Stageshow, Graphify and UI UX Pro Max are offered unticked; pick them by number. If one fails to install, Nomsmin stays installed and the installer tells you what it skipped. Without a terminal to ask in (CI, scripts), it installs no companions unless you pass `--with-companions`, and prints the commands instead.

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
node skills/nomsmin/scripts/blueprint.mjs render examples/rupa-silver
node skills/nomsmin/scripts/scan-project.mjs skills/nomsmin/evals/existing-site-gap-report/files/project --md
node skills/nomsmin/scripts/check-companions.mjs --md
cd skills/nomsmin && claude plugin eval . --allow-tools Write,Edit,Bash --scaffold   # test cases (billed runs)
```

See [AGENTS.md](../AGENTS.md) for repo rules.
