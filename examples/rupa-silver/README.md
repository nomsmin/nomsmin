# Example: Rupa Silver

A made-up Dhaka shop that sells handmade silver jewellery and crochet pattern PDFs, takes bKash and cash on delivery, and is run by an owner plus two helpers. It shows what Nodmin's blueprint looks like partway through a build (phases 2–3 done, phase 4 in progress).

- `docs/nodmin/blueprint.json`: the source of truth (136 items, 215 connections)
- `docs/nodmin/blueprint.html`: open it in a browser, or see it live at https://nomansadi.github.io/nodmin/demo/. Try **How it connects** and click "Refund order"
- `docs/nodmin/blueprint.md`: the readable version Graphify ingests

Regenerate after editing the JSON:

```bash
node ../../skills/nodmin/scripts/blueprint.mjs render .
```
