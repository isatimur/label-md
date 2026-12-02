# Label JSON

One file describes one product, or a batch of variants of it. The JSON Schema is in [../schema.json](../schema.json). Only `product` is required. Leave out any field the user did not give.

## Fields

| Field | Type | Limit | What it holds |
| --- | --- | --- | --- |
| `product` | text, **required** | 60 | The product name: "Sour Cherry & Vanilla". |
| `variant` | text | 60 | The kind or flavour: "Small-batch jam", "Scented candle". |
| `description` | text | 240 | One short line about the product. It is the first thing dropped on a label that is too small. |
| `ingredients` | text | 600 | The ingredients list, as the user gives it. |
| `allergens` | list of text | 16 × 40 | Allergens the user names. Each one prints in **bold** inside the ingredients, and in a "Contains" line. |
| `care` | text | 240 | Storage, use or safety text: "Once open, keep in the fridge." |
| `net` | text | 24 | Net weight or volume with its unit: "340 g", "150 ml", "8 fl oz". |
| `batch` | text | 24 | Batch or lot code. |
| `made` | text | 24 | Date made, as the user writes it. |
| `best_before` | text | 24 | Best-before or use-by date. Change the printed word with `words.best_before`. |
| `maker` | object | | `name` (60), `address` (160), `contact` (80): who made it and where. |
| `claims` | list of text | 4 × 32 | Claims the user gives and can back up, such as "Palm-oil free". They print as small tags. The engine never adds one. |
| `details` | list | 4 | Extra pairs: `{ "label": "Burn time", "value": "About 40 hours" }` (24 and 40 characters). |
| `color` | hex colour | | The accent colour, such as `"#8e1b2f"`. Give each variant its own. |
| `translation` | object | | A second language: `lang` (required), and any of `product`, `variant`, `description`, `ingredients`, `care`. The label prints both, and the printed words ("Ingredients / Ingredientes") in both. |
| `words` | object | 40 each | Override a printed word: `ingredients`, `contains`, `net`, `batch`, `made`, `best_before`, `made_by`. |
| `variants` | list | 60 | One object per flavour or scent. Each takes the fields above that change, plus `count`. |
| `theme` | `apothecary`, `kraft`, `nordic`, `botanical`, `soda` | | Default `apothecary`. See [themes.md](themes.md). |
| `sheet` | `l7160`, `l7163`, `round-40`, `l7167`, `5160`, `5165` | | Default `l7160`. See [sheets.md](sheets.md). |
| `lang` | language tag | | Default `en`. Built-in words for `en`, `pt`, `es`, `fr`, `de`, `it`, `nl`, `ar`, `he`, `ja`, `uk`. `ar`, `he`, `fa` and `ur` read right to left. |
| `$schema` | URL | | Lets editors check the file. |

Limits count characters. Any other field is an error.

## Variants and counts

Each variant starts from the top-level fields and replaces the ones it names. A variant's `count` is how many copies to print. With no counts, the variants share one sheet evenly. `--count N` sets the copies for every variant without its own `count`.

## CSV

`--csv variants.csv` fills `variants` from a spreadsheet. The first row names the columns. Allowed columns: `product`, `variant`, `description`, `ingredients`, `care`, `net`, `batch`, `made`, `best_before`, `allergens`, `claims`, `color`, `count`. Separate several allergens or claims with `;`. Empty cells keep the top-level value.

```csv
product,color,ingredients,allergens,batch,count
Mango Habanero,#e0332b,"Mango (40%), habanero chillies (20%), cider vinegar, salt.",,SB-118,7
Smoked Chipotle,#7a3418,"Tomato, chipotle chillies (18%), cider vinegar, mustard seed.",mustard,SB-119,7
```

## Claims

`validate` warns when `product`, `variant`, `description` or `care` holds a word such as "organic", "vegan", "gluten-free", "natural", "cures" or "certified". These can be legal claims. Keep one only when the user says so, and move it to `claims`.

## Example

```json
{
  "product": "Heather Honey",
  "variant": "Spring harvest",
  "ingredients": "Honey.",
  "care": "Not for babies under one year.",
  "net": "500 g",
  "batch": "L26-07",
  "best_before": "Jul 2028",
  "maker": { "name": "Apiário Carvalho Velho", "address": "Lugar de Souto Escuro 7, Gerês, Portugal" },
  "translation": { "lang": "pt", "product": "Mel de Urze", "ingredients": "Mel.", "care": "Não adequado a bebés com menos de um ano." },
  "theme": "botanical",
  "sheet": "l7163",
  "lang": "en"
}
```
