# Example: Rupa Silver

A made-up Dhaka shop that sells handmade silver jewellery and crochet pattern PDFs, takes bKash and cash on delivery, and is run by an owner plus two helpers. It shows what Nomsmin's blueprint looks like partway through a build (phases 2–3 done, phase 4 in progress).

- `docs/nomsmin/blueprint.json`: the source of truth (136 items, 215 connections)
- `docs/nomsmin/blueprint.html`: open it in a browser, or see it live at https://nomansadi.github.io/nomsmin/demo/. Try **How it connects** and click "Refund order"
- `docs/nomsmin/blueprint.md`: the readable version Graphify ingests

Regenerate after editing the JSON:

```bash
node ../../skills/nomsmin/scripts/blueprint.mjs render .
```
