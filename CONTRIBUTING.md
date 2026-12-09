# Contributing to Nomsmin

Thanks for helping. Nomsmin is an agent skill, so most contributions are writing: clearer instructions, better checklists, sharper safety rules. Scripts matter too, but they stay small.

## Good first contributions
- A checklist item that's wrong, vague or missing in `skills/nomsmin/references/`.
- A test case in `skills/nomsmin/evals/` that shows the skill doing the wrong thing.
- A real-world blueprint example for a different kind of site (bookings, courses, SaaS).
- Install paths for an agent we don't cover yet (`install.mjs` and `scripts/check-companions.mjs`).

## Ground rules
- Read [AGENTS.md](AGENTS.md). The same rules apply to people: agent-neutral, zero-dependency Node scripts, a short SKILL.md, and safety rules as the floor.
- Explain *why* in instructions. "Always X" with no reason gets ignored by models and people alike.
- Keep user-facing words plain. The audience is vibe coders and designers.
- One change per PR. Behaviour changes need a test case or a before/after run.

## How to propose a change
1. Open an issue (or a [discussion](https://github.com/NomanSadi/nomsmin/discussions) for open-ended ideas) first for anything bigger than a typo, so we can agree on the direction.
2. Fork, branch, make the change.
3. Run the checks in [AGENTS.md](AGENTS.md#checks-to-run-before-finishing).
4. If behaviour changed, run the relevant test cases with and without your change and paste the difference in the PR.
5. Bump the version and add a `skills/nomsmin/CHANGELOG.md` entry.

## Reporting a bug in the skill
Include the agent you used, the prompt, what Nomsmin did, what you expected, and the files in `docs/nomsmin/` if you can share them. Remove keys and personal data first.

## Security
Don't open public issues for vulnerabilities, in Nomsmin's scripts or in code it told an agent to write. See [SECURITY.md](SECURITY.md).
