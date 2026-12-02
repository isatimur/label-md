# Sticker sheets

Each sheet comes from the maker's published template. All sizes are in millimetres. List them with `node "ENGINE" sheets`, or `sheets --json` for every number.

**Check the code printed on the user's pack.** Brands, and even batches of the same brand, differ by a millimetre or two. Always print the test page on plain paper first: `node "ENGINE" test-page --sheet <id>`.

| Id | Sheet | Paper | Labels | Label size | Grid | Top / left margin | Pitch across / down | Gap across / down |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `l7160` | Avery L7160 (also J8160, L7560) | A4 | 21 | 63.5 × 38.1 | 3 × 7 | 15.15 / 7.21 | 66.04 / 38.1 | 2.54 / 0 |
| `l7163` | Avery L7163 (also J8163, L7563) | A4 | 14 | 99.1 × 38.1 | 2 × 7 | 15.15 / 4.65 | 101.6 / 38.1 | 2.5 / 0 |
| `round-40` | Round 40 mm, 24 up (for example OnlineLabels EU30109) | A4 | 24 | 40 across | 4 × 6 | 16 / 17.5 | 45 / 45 | 5 / 5 |
| `l7167` | Avery L7167, one full-page label | A4 | 1 | 199.6 × 289.1 | 1 × 1 | 3.95 / 5.2 | | |
| `5160` | Avery 5160 (also 5260, 8160) | US Letter | 30 | 66.7 × 25.4 (2 5/8 × 1 in) | 3 × 10 | 12.7 / 4.76 (1/2 / 3/16 in) | 69.85 / 25.4 (2 3/4 / 1 in) | 3.18 / 0 |
| `5165` | Avery 5165, one full-sheet label | US Letter | 1 | 215.9 × 279.4 (8 1/2 × 11 in) | 1 × 1 | 0 / 0 | | |

The pitch is the distance from one label's edge to the same edge of the next. The gap is the pitch minus the label size. A test checks that every grid adds up to its page.

## Layouts

The label's shape picks the layout: a card for L7160, a wide strip for L7163 and 5160, a lid for round labels, and a tall page for the full-page sheets. A round lid shows the product, the variant, the net amount, the date and the batch. Put the full ingredients on the jar label.

Small labels hold less text. When the text does not fit, the engine first shrinks it (never below 4.5 pt), then drops the description, then the maker name above the product (it still prints in the "Made by" line). If it still does not fit, the HTML shows a red note on screen. The note does not print.

## A sheet that is not in the list

- Same label size, grid and margins as a sheet here: use that sheet.
- Anything else: render single labels with bleed, `--size WxH` (mm) or `--size round-50`, and cut them out, or send the file to a print shop.

## Part-used sheets and printer drift

- `--start N` begins at label N (1 is top left, counting across).
- `--nudge x,y` moves every label x mm right and y mm down. Find the numbers with the test page. Keep within 10 mm.
