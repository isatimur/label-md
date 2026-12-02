# label-md

[![CI](https://github.com/isatimur/label-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/label-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/label-md)](https://github.com/isatimur/label-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-1f4a3f)](https://isatimur.github.io/label-md/)

Make product labels for jars, candles and soap, laid out to print on standard sticker sheets.

![A jam label on kraft paper: Sour Cherry and Vanilla in a chunky slab face, the flavour in marker, and a round stamp for 340 g](site/shots/kraft.jpg)

label-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/label-md/

## What it does

- Turns product details into a small JSON file, and the JSON into one print-ready HTML sheet.
- Places every label on the published grid of the sheet: Avery L7160, L7163, L7167, 5160, 5165, and a round 40 mm sheet.
- Makes single labels at any size with 3 mm bleed, and an outline-only test page to check alignment.
- Prints batches: one label per flavour, from the JSON or from a CSV.
- Ships five themes, each with its own type, paper and ornament.
- Never adds a claim such as "organic" or "vegan". It warns when your text holds one.
- Prints two languages on one label. Escapes all text. Arabic and Hebrew run right to left.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

**Check the code on your sticker pack.** Brands differ by a millimetre or two. Print the test page on plain paper first.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/label-md
/plugin install label-md@label-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/label-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/label-md render jam.json --sheet l7160 --out jam.html
```

## Ask your agent

> Labels for my damson jam on Avery L7160. 340 g, batch HL-05, best before November 2027. Hollow Lane Preserves, 4 Hollow Lane.

The skill will:

1. Ask for the details it does not have yet, and the code on your sticker pack.
2. Write a small JSON file next to your notes, and check it.
3. Show your label in three themes, so you can pick one.
4. Render the sheet and the alignment test page, and open them for you to print.

The skill never invents ingredients, weights, dates or claims.

## Themes

| | |
| --- | --- |
| ![Apothecary: a soap label in Caslon capitals in a notched frame](site/shots/apothecary.jpg) **apothecary**: an old chemist's label | ![Nordic: a candle label in a lower-case grotesk with a colour dot](site/shots/nordic.jpg) **nordic**: Scandinavian minimal |
| ![Kraft: a jam label on kraft paper with a stamped weight](site/shots/kraft.jpg) **kraft**: farmers-market kraft | ![Soda: a hot sauce label with a sunburst and a starburst](site/shots/soda.jpg) **soda**: retro soda pop |
| ![Botanical: a bilingual honey label with a leafy sprig](site/shots/botanical.jpg) **botanical**: herbarium sprigs in SVG | |

More in [skills/label-md/references/themes.md](skills/label-md/references/themes.md). Sheet sizes are in [skills/label-md/references/sheets.md](skills/label-md/references/sheets.md).

## Use the CLI

From a clone, run `node cli/label-md.mjs <command>`.

```text
label-md validate  <label.json> [--csv variants.csv]
label-md render    <label.json> [--theme <id>] [--sheet <id>] [--csv variants.csv]
                   [--count N] [--start N] [--nudge x,y] [--out labels.html]
label-md render    <label.json> --size 90x55 [--guides]     one label per page, 3 mm bleed
label-md preview   <label.json> [--themes a,b,c|all] [--out previews.html]
label-md test-page [--sheet <id>] [--nudge x,y]             outlines only
label-md pdf       <labels.html> [--out labels.pdf]          only when Playwright is installed
label-md sheets | themes [--json]
```

The input format is in [skills/label-md/references/schema.md](skills/label-md/references/schema.md) and [schema/label-md.schema.json](schema/label-md.schema.json). The five makers in [examples/](examples/) are made up.

## Develop

```bash
npm test             # engine, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x sheet prints on the right pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
