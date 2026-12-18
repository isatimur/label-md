---
name: label-md
description: Make product labels for jars, candles, soap, hot sauce, honey and other small-batch goods, laid out to print on standard sticker sheets (Avery L7160, L7163, 5160, round 40 mm, full page) or as single labels with bleed. Use when the user wants labels for things they make and sell or give away, a sticker sheet of jar labels, a batch of labels from a CSV, or an alignment test page for their printer.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/label-md/
  repository: https://github.com/isatimur/label-md
---

# label-md

Turn the user's product details into labels laid out on a sticker sheet. The output is one HTML file. The user opens it, prints it on their sheet, or saves it as PDF.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/label-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/label-md.mjs" help`. Keep the quotes; the command works in bash and zsh. In a clone of the repository, `node cli/label-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/label-md.mjs`.

## Rules

- **Never invent facts.** Use only the ingredients, weights, dates, batch codes, names and addresses the user gives. Ask for what is missing.
- **Never add a claim.** Do not write "organic", "vegan", "natural", "gluten-free", "handmade with love" or any health or legal claim unless the user gives it and can back it up. Put a claim the user gives in `claims`. If `validate` warns about a claim word, ask the user before you keep it.
- **Keep the user's words.** Fix spelling. Do not add slogans or quotes.
- **Keep the user's files.** Do not overwrite or delete their notes, JSON or CSV.
- Food and cosmetics have legal labelling rules. The skill lays the label out; it does not check the law. Say so once if the user sells the product.
- Write the label in the user's language. Set `lang`. For a second language, use `translation`.

## Workflow

### 1. Collect the details

Ask in one message for what you do not have yet:

- product name, and the flavour or kind (`variant`)
- ingredients, and any allergens the user names
- net weight or volume, with its unit
- batch code, date made, best-before date
- maker name and address
- the sticker sheet: **ask for the code printed on the pack** (for example "L7160" or "5160")

If the user says "no questions", take the defaults: theme `apothecary`, sheet `l7160`, no description, no claims. Leave out any field the user did not give. Say which defaults you took.

### 2. Write the JSON

Write `labels.json` next to the user's notes. Every field is in [references/schema.md](references/schema.md).

```json
{
  "product": "Sour Cherry & Vanilla",
  "variant": "Small-batch jam",
  "ingredients": "Sour cherries (55%), cane sugar, lemon juice, vanilla pod.",
  "net": "340 g",
  "batch": "HL-2611-04",
  "best_before": "Nov 2027",
  "maker": { "name": "Hollow Lane Preserves", "address": "4 Hollow Lane, Little Wendle" },
  "theme": "kraft",
  "sheet": "l7160",
  "lang": "en"
}
```

Several flavours or scents: add `variants`, one object per flavour, each with only the fields that change. Many variants in a spreadsheet: keep them in a CSV and pass `--csv variants.csv` (columns in [references/schema.md](references/schema.md)).

### 3. Validate

```bash
node "ENGINE" validate labels.json
```

Fix every error and run it again. Read the warnings and act on them: a claim word, or a missing maker name.

### 4. Pick the sheet

List the sheets with `node "ENGINE" sheets`. Match the code on the user's pack. The sizes are in [references/sheets.md](references/sheets.md). If the code is not in the list, use `--size WxH` to make single labels and tell the user to cut them, or pick the sheet with the same label size, grid and margins.

Small labels hold less text. If the text does not fit, the HTML shows a red note on screen. Then cut the description, or use a bigger label.

### 5. Show the themes

Skip this step when the user named a theme. Otherwise render three themes side by side and ask the user to pick one. The themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview labels.json --sheet l7160 --out labels-previews.html
```

Use `--themes all` to show all five. Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

### 6. Render and open

```bash
node "ENGINE" render labels.json --theme kraft --sheet l7160 --out labels.html
```

Useful options: `--count N` copies of each label, `--start N` to begin on label N of a part-used sheet, `--nudge x,y` to move every label by millimetres when the printer is off. For one label per page with 3 mm bleed (a print shop, a cutting machine): `--size 90x55` or `--size round-50`, and `--guides` to print the trim lines.

Open `labels.html`. To print: margins "None", scale 100% (not "Fit to page"), "Background graphics" on.

`node "ENGINE" pdf labels.html --out labels.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

### 7. Test the alignment first

Before the user prints on a real sticker sheet, give them the test page:

```bash
node "ENGINE" test-page --sheet l7160 --out test-page.html
```

They print it on plain paper at 100%, lay it on a sticker sheet and hold both to a window. If the outlines sit 1 mm low, render again with `--nudge 0,-1`.

## Report back

Tell the user the output path, the theme, the sheet name and code, how many labels and sheets, and any warnings. Remind them to check the code on their pack and to print the test page first. Keep it short.

## Troubleshooting

- **Labels are off by a millimetre or two.** Print the test page, measure, and use `--nudge x,y`.
- **Labels are shifted a lot, or the grid is wrong.** The pack is a different sheet. Check the code on the pack.
- **A red note says the text does not fit.** Shorten the description or the care text, or pick a bigger label.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.

## Related skills

When the job grows past label-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/label-md.

- `nutrition-md`, when the food label needs a nutrition panel: `/plugin install nutrition-md@artifacts`
- `shelftalker-md`, when the shop shelf needs price tags: `/plugin install shelftalker-md@artifacts`
- `shipping-md`, when the products ship with packing slips: `/plugin install shipping-md@artifacts`
