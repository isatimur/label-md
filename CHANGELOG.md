# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `label-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details and the sheet code, writes a JSON file, validates it, shows theme previews, and renders the sheet and the alignment test page.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `test-page`, `sheets`, `themes` and `pdf`.
- Six sticker sheets from published templates: Avery L7160, L7163, L7167, 5160, 5165, and a round 40 mm sheet. Options `--count`, `--start` and `--nudge`.
- Single labels at any size with 3 mm bleed, trim and safe guides.
- Batches: variants in the JSON or from a CSV file, each with its own count and colour.
- Five themes: `apothecary`, `kraft`, `nordic`, `botanical` and `soda`.
- Text fits each label: it shrinks to no less than 4.5 pt, then drops the description; a note on screen says when it still does not fit.
- Bilingual labels, built-in label words in eleven languages, right-to-left text. All user text is escaped.
- `validate` warns about claim words such as "organic" or "vegan". The engine never adds a claim.
- Five fictional examples: jam, candle, soap, hot sauce (with CSV) and a bilingual English and Portuguese honey.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/label-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/label-md/releases/tag/v0.1.0
