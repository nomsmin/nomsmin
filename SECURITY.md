# Security policy

Nomsmin tells coding agents how to build secure systems, so a flaw in its guidance can spread to every site built with it. We take reports seriously.

## What to report
- Guidance in `skills/nomsmin/` that leads an agent to write insecure code (for example, a permission check in the wrong place, or unsafe webhook handling).
- A safety rule that can be bypassed by the skill's own instructions or by a companion skill.
- A bug in `scripts/` or `install.mjs` that reads, writes or runs anything it shouldn't.

## How to report
Use GitHub's **private vulnerability reporting** (Security tab → "Report a vulnerability") on this repository. Please include the affected file, a short explanation, and, if you can, the prompt and agent output that showed the problem.

Please don't open a public issue or PR until a fix is released.

## What happens next
- We aim to acknowledge reports within 3 days and to agree on a fix plan within 14.
- Fixes ship as a new version with a changelog entry marked *applies to existing sites*, so sites built with older versions get offered the fix.
- We credit reporters in the changelog unless you'd rather stay anonymous.

## Scope notes
Nomsmin's scripts are read-only except `blueprint.mjs render` and `check --update`, which write inside `docs/nomsmin/`, and `install.mjs`, which copies the skill into agent skill folders. None of them make network requests.
