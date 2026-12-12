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
```

Restart your agent, then describe your site, or call it directly: `/nomsmin` in Claude Code, `$nomsmin` in Codex, or "use nomsmin" anywhere.

## Works with

Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Copilot CLI, Pi, Hermes, Grok Build, Kimi Code, OpenClaw, and any agent that reads Agent Skills.

## Recommended companions

Optional. Nomsmin detects them and decides who owns what.

| Skill | What it adds | Install |
| --- | --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable) | Design direction, polish and critique | `npx impeccable install` |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills) | Motion, interaction feel and UI library picks | `npx skills add emilkowalski/skills` |
| [Graphify](https://github.com/Graphify-Labs/graphify) | A knowledge graph of your codebase and blueprint | `uv tool install graphifyy && graphify install` |

## Development

```bash
node skills/nomsmin/scripts/blueprint.mjs validate skills/nomsmin/assets/blueprint-example.json
node skills/nomsmin/scripts/blueprint.mjs render examples/rupa-silver
node skills/nomsmin/scripts/scan-project.mjs skills/nomsmin/evals/existing-site-gap-report/files/project --md
node skills/nomsmin/scripts/check-companions.mjs --md
cd skills/nomsmin && claude plugin eval . --allow-tools Write,Edit,Bash --scaffold   # test cases (billed runs)
```

See [AGENTS.md](../AGENTS.md) for repo rules.
