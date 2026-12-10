# Villa Niccolai theme source

This branch holds the source the `main` branch (the Shopify theme) is built from.
Shopify only syncs `main`; nothing here reaches the store.

- `vn-src/` theme source. Bilingual text is written inline as `⟦italiano‖english⟧`
  (printed text) or `⟪italiano‖english⟫` (inside a Liquid expression).
- `scripts/build.py` turns `vn-src/` into the theme: it moves every text into
  `locales/it.json` and `locales/en.default.json`, writes the product meta and icon
  snippets from `tools/catalog.json`, and compiles Tailwind into `assets/vn.css`.
- `tools/` local preview (LiquidJS, port 4321), theme check, screenshot and
  interaction scripts used to compare against the Lovable site.

The scripts expect this layout:

    /home/claude/vn-src
    /home/claude/scripts
    /home/claude/tools            (npm install)
    /home/claude/work/villa-niccolai-theme   (checkout of main)

Then `python3 /home/claude/scripts/build.py` rebuilds the theme in the checkout.
`build.py` deletes everything in the checkout except `.git` and `LICENSE.md` before writing.
