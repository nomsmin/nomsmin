# Design review before the build (opt-in)

Read this only when the owner asks for it: "let me review the design before you build", "design it first", "I want to mark what to change", "show me mockups first", "design it in Figma", "recreate my app in Figma", or "let another agent do the design". **Never offer it in the default flow or to a beginner who didn't ask.** The normal path (3 directions in the Brand tab, then build with the screenshot loop) is faster and usually enough. This path suits designers and owners who want to sign off on every page first.

Three choices, each optional, recorded under `## Design` in `decisions.md`:

| Choice | Options |
| --- | --- |
| Where the owner reviews | The review page (default, no accounts) or Figma (section "In Figma") |
| Where the design starts | New design (the loop below), or **the app as it's built today**, recreated 1:1 (section "Starting from an app that already exists") |
| Who does which job | One agent does everything (default), or a team: one agent designs and revises, another builds (section "A team of agents") |

## The loop

```
references and ideas → mockups v1 → owner marks problems → agent revises → v2 → ... → owner approves → build from the approved round
```

1. **Collect what they like.** Reference sites, screenshots, rough sketches, "like this but calmer". The rules in `design-reference.md` still apply: learn the patterns, never copy logos, words, photos or an exact palette and font pair.
2. **Design first, as usual.** Run `design-invention.md` (concept, design dice, 3 directions). The owner picks one. Set the brand in `blueprint.json` so the tokens exist before any mockup.
3. **Write the mockups.** One static HTML file per key page in `docs/nomsmin/mockups/v1/` (`home.html`, `pricing.html`, `book.html`...). Use the brand tokens as CSS variables, real words where you have them, and a phone layout (`@media`). No frameworks, no build step, so the page opens straight from the folder. Images go next to them (`mockups/v1/img/`). Start with the 2 to 4 pages that set the look; the rest follow the same system later. Screenshots (`.png`, `.jpg`, `.webp`) work too, for example of a design the owner made elsewhere.
4. **Make the review page and hand it over:**
   ```bash
   node <skill-dir>/scripts/design-review.mjs board <project-dir>
   ```
   It writes `docs/nomsmin/design-review.html`. Tell the owner, in plain words: *"Open design-review.html in your browser. Press Add notes, click anything you'd change and type what's wrong. Switch to Phone to check the small screen. When you're done, press Export notes and give me the file, or press Copy and paste it here."* Notes stay in their browser until they export, and nothing is sent anywhere.
5. **Read the notes.**
   ```bash
   node <skill-dir>/scripts/design-review.mjs import <project-dir> <design-notes-v1.json>
   node <skill-dir>/scripts/design-review.mjs status <project-dir>
   ```
   Each note has the page, desktop or phone, where it was pinned and the element under the pin (its text and a selector), so you know exactly what "make this bigger" means. Feedback given in the chat or on a marked-up screenshot goes in with `note <project-dir> --page home --text "..."`.
6. **Revise in a new round.** Copy the round to `mockups/v2/`, make the changes, and run the five checks and the contrast check again (`design-invention.md`, `brand-theme.md`). Never edit an old round: the owner compares v1 and v2. If a note asks for something that breaks a safety rule, contrast or a choice the owner already locked, don't silently ignore it: answer it.
7. **Answer every note**, in one plain sentence each:
   ```bash
   node <skill-dir>/scripts/design-review.mjs answer <project-dir> n3 --status fixed --reply "Fixed in v2: the button is bigger and green"
   node <skill-dir>/scripts/design-review.mjs answer <project-dir> n4 --status kept --reply "Kept: lighter grey text would be hard to read"
   node <skill-dir>/scripts/design-review.mjs answer <project-dir> n5 --status question --reply "Green like the logo, or a brighter lime?"
   ```
   Then run `board` again. The new page shows v2 with every earlier note and its answer.
8. **Approval.** Only the owner approves, in the chat or with the page's Approve button plus "approved" in the chat. Then:
   ```bash
   node <skill-dir>/scripts/design-review.mjs approve <project-dir> --round v2
   ```
   It refuses while notes are still open. Use `--force` only if the owner says "approve it anyway", and note which ones were left. Write `design_review: approved v2 (<date>)` under `## Design` in `decisions.md`.

Stop after 3 rounds with the same kind of complaint and ask one direct question ("Is it the colours, the spacing or the overall feel?"). Going round in circles costs the owner time and credits.

## Building from the approved round

- The approved mockups are the visual target for Phases 1, 3 and 6. Match them: same sections, order, spacing rhythm, type and words. The code still uses `theme.css` tokens (`check-tokens.mjs`), real components and the motion rules, so the mockup's CSS is a reference, never copied in.
- Make reference screenshots once from the mockups at the same sizes as the build, then compare each built page:
  ```bash
  node <skill-dir>/scripts/screenshot.mjs file://<project-dir>/docs/nomsmin/mockups/v2/home.html --out docs/nomsmin/screens/approved --views desktop-light,phone-light
  node <skill-dir>/scripts/pixel-diff.mjs docs/nomsmin/screens/approved/<shot>.png docs/nomsmin/screens/<shot>.png --out docs/nomsmin/screens/diff-home.png
  ```
  The diff is a guide, not a gate: real data, fonts and motion make 0% impossible. Look at the red areas and fix what's really different.
- A change the owner asks for after approval goes into a new round (`v3`) and is approved again, so the approved design always matches what was built.
- Pages that weren't mocked up follow the approved pages' system.

## In Figma

The same loop, but the rounds are pages in a Figma file ("v1", "v2" ...) and the owner's notes are Figma comments. It needs Figma's own MCP server, which can draw editable frames, plus a token for the comments.

**What the owner sets up once** (tell them exactly this; their agent may already have some of it):

1. A Figma plan that can write to files through the MCP: a **Full seat** on Professional, Organization or Enterprise, or the free **Education** plan. A Dev seat writes only in drafts, and the Starter plan's read limit (a handful of calls a month) is too small for this loop. Figma calls writing a free beta that will later be paid per use: check figma.com/pricing.
2. Figma's MCP server in the agent that does the design, signed in once in the browser:

   | Agent | Setup |
   | --- | --- |
   | Claude Code | `claude plugin install figma@claude-plugins-official` (or `claude mcp add --transport http figma https://mcp.figma.com/mcp`) |
   | Gemini CLI | `gemini extensions install https://github.com/figma/mcp-server-guide`, then `/mcp auth figma` inside Gemini |
   | Cursor, Codex, Copilot | Figma's plugin for that agent, or add the remote server `https://mcp.figma.com/mcp` |
   | Others | Any agent that supports remote (Streamable HTTP) MCP servers, with the URL above |

   Only the remote server can write. The desktop app's local server is read-only.
3. A personal access token for the comment loop: Figma > Settings > Security > Personal access tokens, with **File content: read** and **Comments: read and write**. They paste it into their terminal as `export FIGMA_TOKEN=...` or into `.env.local`. It's a secret (safety rule 4): never write it into a file that gets committed, never print it, and never put it in `decisions.md`. Tokens expire; when `figma check` fails, ask for a new one.

**The loop in Figma:**

1. Make a file (Figma's `create_new_file` tool) or use the one the owner gives, then `design-review.mjs figma link <project-dir> --file <figma-url>` and `figma check`.
2. Draw round 1 on a page named `v1`, one frame per page and size, named like `Home (desktop)` and `Home (phone)`. Follow Figma's own skills for this (`figma-use` and `figma-generate-design`); they say how to use the tools safely. Two ways in:
   - **From Nomsmin's mockups** (best for a new design): write the mockups as in step 3 of the loop, then capture each one with Figma's `generate_figma_design` (a page served from `localhost`) or `html_to_figma` (a static HTML file). This keeps the Figma design and the code in step.
   - **Drawn directly** with `use_figma`: put the brand tokens in as Figma variables first, so the owner can tweak colours and fonts as real styles.
3. The owner comments on frames in Figma. Then `figma pull` adds each open comment as a note, with its page (the round), frame and the node it's pinned to. Look at that node with Figma's `get_screenshot` or `get_design_context` before changing it.
4. Revise on a new page `v2` (duplicate `v1`, then change it), so the old page and its comments stay for comparison. Answer every note with `answer` as usual, then `figma reply` posts each answer under its comment. Figma's API can't resolve comments: the owner resolves them in Figma.
5. If the owner edits the design in Figma themselves, that counts as feedback too: read the changed frames with `get_design_context`.
6. On approval, run `approve --round v2` and read the final colours, fonts and spacing back with Figma's `get_variable_defs` into `blueprint.json` `brand`, so `theme.css` stays the single source of tokens. Map each approved frame to the matching page in the blueprint.
7. When building, use `get_design_context` and `get_screenshot` per frame as the visual target (instead of the HTML mockups), then compare the built page with the frame's screenshot using `pixel-diff.mjs` at the same size.

Figma reads count against the account's daily limit, writes don't. A round usually takes 5 to 15 reads. Don't use Figma's image or icon generation (it spends the owner's Figma AI credits) unless they ask.

## Starting from an app that already exists

When the owner has a working app but no design file ("recreate my app in Figma exactly, then we improve it"), round 1 is the app as it is, not a new design:

1. Get it running locally (`npm run dev` or the project's own command). List the screens from the routes, or ask the owner for the 5 to 10 that matter most. Use sample data, never real customers' data.
2. **Web app:** capture each screen at desktop and phone width into page `v1 (as built)` with Figma's `generate_figma_design` (or, without Figma, `screenshot.mjs` into `docs/nomsmin/mockups/v1/`). **Desktop or phone app:** take screenshots and rebuild each screen with `use_figma`, matching the screenshot.
3. Check it's really 1:1: compare Figma's `get_screenshot` of each frame with the app's screenshot (`pixel-diff.mjs`) and fix what drifted. Don't "improve" anything in round 1. Its job is to be an exact copy, so the owner can see their app and mark what to change.
4. Optional but worth it: turn repeated parts (buttons, cards, nav) into components and the app's colours and fonts into variables, so later rounds stay consistent.
5. Then run the normal loop from round 2. In an existing project, the build that follows is a change to existing code (`existing-project.md` rules: never a second auth system or user table).

## A team of agents

The owner can give the design rounds to one agent and the build to another, for example to spend one subscription's credits on design and keep another for the build:

```bash
node <skill-dir>/scripts/design-review.mjs team <project-dir> --design gemini-cli --build claude-code
node <skill-dir>/scripts/design-review.mjs team <project-dir> --set review=cursor     # any role name works
```

It writes `docs/nomsmin/team.json`. Everything a role needs lives in the project folder (mockups or the Figma link, `design-feedback.json`, `blueprint.json`, `decisions.md`), so any agent can pick up. At the start of a session, read `team.json`: if the next step belongs to a different agent, say so in one line ("The design rounds are Gemini CLI's job in this project. Want me to do it anyway?") and do it only on a yes.

When a role finishes (the design is approved, or the build needs a design change), write the handoff and tell the owner the exact next step:

```bash
node <skill-dir>/scripts/design-review.mjs handoff <project-dir> --to build
```

It writes `docs/nomsmin/handoff.md` (what's approved, where it is, what to read, what to do next, open notes) and prints what the owner types in the next agent, for example `/nomsmin continue from docs/nomsmin/handoff.md`. Each agent needs Nomsmin installed (`npx nomsmin` installs it in every agent at once), and the design agent needs the Figma MCP if Figma is used. The safety rules and the owner's locked choices bind every agent on the team.

## Done when

- [ ] The owner asked for this path (it was never pushed on them).
- [ ] In Figma: the token stayed out of every committed file, and every answered comment got its reply.
- [ ] Starting from an existing app: round 1 matched the app before anything changed.
- [ ] With a team: `handoff.md` was written and the owner was told what to type in the next agent.
- [ ] Every note has an answer (`status` shows 0 open), and questions were asked in the chat.
- [ ] One round is approved in `design-feedback.json`, `blueprint.json` (`design.review`) and `decisions.md`.
- [ ] The built pages were compared with the approved round on desktop and phone.
