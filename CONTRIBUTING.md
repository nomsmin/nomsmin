# Contributing to Nomsmin

Thanks for helping. Nomsmin is an agent skill, so most contributions are writing: clearer instructions, better checklists, sharper safety rules. Scripts matter too, but they stay small.

## Good first contributions
- **A new style for the library** (see below). It's one JSON file, and it's the easiest way to make Nomsmin's designs better for everyone.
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
1. Open an issue (or a [discussion](https://github.com/nomsmin/nomsmin/discussions) for open-ended ideas) first for anything bigger than a typo, so we can agree on the direction.
2. Fork, branch, make the change.
3. Run the checks in [AGENTS.md](AGENTS.md#checks-to-run-before-finishing).
4. If behaviour changed, run the relevant test cases with and without your change and paste the difference in the PR.
5. Bump the version and add a `skills/nomsmin/CHANGELOG.md` entry.

## Adding a style

Nomsmin's design dice pick styles from `skills/nomsmin/styles/` and invent new sections from them, so every style added makes every future site more varied. A style is a description of how a great site works, never a copy of it.

0. Run `node skills/nomsmin/scripts/styles.mjs coverage` to see which kinds of site have fewer than two styles. Those help most.
1. Find 1 to 3 sites with the same feel (Framer templates are a good source). Study them on desktop and phone: `node skills/nomsmin/scripts/screenshot.mjs <url>`.
2. Run `styles.mjs new <url> --name "Name" --tags a,b,c,d,e,f` to draft the file with the next free number (or copy an existing style), and fill in every TODO:
   - **tags:** about 10, lowercase, hyphenated: business types, audience and mood (`gym, fitness, strength, dark, bold`).
   - **color_pattern:** the *pattern*, never colour codes: light, dark or grey base, where the accent goes, colour moments, image treatment. Sites use their own brand colours.
   - **sections:** at least 4 (hero plus 3), each described as layout, media, type, motion and interaction, plus the ingredient ids it uses from `styles/ingredients.json`. If an idea isn't in the ingredient list yet, add it there with its build, phone, speed and reduced-motion notes.
   - **signature, motion, human_touches, donts, clashes_with** and **sources** (the URLs you studied).
3. Run `node skills/nomsmin/scripts/styles.mjs validate` and try it: `styles.mjs pick --tags <your tags> --no-history`.
4. Rebuild the gallery: `styles.mjs gallery --out docs/styles/index.html`.
5. Open a PR with the label `new-style`. Don't copy text, images or code from the sites you studied.

Not up for writing JSON? [Suggest sites](https://github.com/nomsmin/nomsmin/issues/new?template=new-style.md) and we'll study them.

Ratings from users arrive as `style-feedback` issues. Maintainers update each style's `score`, and fix or retire (`"status": "retired"`) styles people don't like.

## Reporting a bug in the skill
Include the agent you used, the prompt, what Nomsmin did, what you expected, and the files in `docs/nomsmin/` if you can share them. Remove keys and personal data first.

## Security
Don't open public issues for vulnerabilities, in Nomsmin's scripts or in code it told an agent to write. See [SECURITY.md](SECURITY.md).
