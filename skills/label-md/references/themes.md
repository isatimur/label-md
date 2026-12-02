# Themes

Each theme has its own type, paper and ornament. List them with `node "ENGINE" themes`. Every theme works on every sheet: it has a card layout (L7160), a wide strip (L7163, 5160), a round lid (40 mm) and a full page (L7167, 5165).

| Theme | Look | Type | Good for |
| --- | --- | --- | --- |
| `apothecary` | An old chemist's label: a notched double frame, centred text, one chemist's red. | Libre Caslon Display capitals, Libre Caslon Text. | Soap, balms, bitters, tinctures, anything sold in a brown or clear bottle. |
| `kraft` | Brown kraft paper with fibres, a stitched edge, a stamped net weight. | Alfa Slab One, Caveat Brush for the flavour, Zilla Slab. | Jam, chutney, granola, market stalls. |
| `nordic` | White space, hairline rules, one colour dot for the flavour, data in mono. | Schibsted Grotesk in lower case, DM Mono. | Candles, tea, coffee, anything with a quiet shelf. |
| `botanical` | A herbarium page with leafy sprigs drawn in SVG, and berries. | Fraunces, mostly italic. | Honey, herbs, teas, garden produce. |
| `soda` | Retro soda pop: a sunburst, a ribbon, a yellow starburst for the net amount. | Shrikhand with a drop shadow, Rubik. | Hot sauce, lemonade, sweets, anything loud. |

`color` on a label or a variant sets the accent: the jam colour in `kraft`, the dot in `nordic`, the leaves in `botanical`, the name in `soda`, the rules in `apothecary`.

## Pick a theme

- The user named one: use it.
- Old-fashioned, trustworthy, a bottle: `apothecary`.
- Homemade food for a market: `kraft`.
- Modern, calm, a gift shop: `nordic`.
- From a garden, a field or a hive: `botanical`.
- Spicy, sweet or fun: `soda`.
- Not sure: render `preview` and let the user choose. `--themes all` shows all five.
