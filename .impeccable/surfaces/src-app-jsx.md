---
version: 1
slug: "src-app-jsx"
primary_target: "src/App.jsx"
related_targets: []
---

# Split screen (BayarHub)

Scope: the single-page splitter (people, items, tax, results, share) plus the saved-bills sheet. Mode: Operate. Audience and job: see PRODUCT.md. Constraints: phone first, one-handed, totals reconcile to the cent.

## Direction contract

- **THESIS:** Every person is a banknote. The split reads as money being handed over, each diner owning one Malaysian note colour; it refuses the white-card, one-accent fintech default.
- **OWN-WORLD:** Cool polymer-grey ground, a deep ink-teal shell header, and six person colours taken from the note series (RM1 blue, RM5 green, RM10 red, RM20 orange, RM50 teal, RM100 purple). Fine guilloche line work (SVG) appears only on note surfaces. Archivo is used throughout: its expanded width sets denominations and amounts, its normal width sets UI text, and all numbers are tabular.
- **STORY:** The holder enters people and items, assigns each dish to whoever ate it (or flips to Equal), sets tax %, sees each person's note with items share, tax share and total, optionally converts every amount to another currency (user: "add option to convert to other currency especially asians… latest convert rate"; daily keyless rates, cached for offline), then shares the summary to the group chat.
- **FIRST VIEWPORT:** The header holds the bill name and its grand total in expanded figures, with a strip of mini notes (one per person) under the total. Only the total and the strip stay pinned while scrolling; the bill name scrolls away, because the phone viewport is the budget (PRODUCT.md principle 1, thumb first). Below it are the Equal/By item segmented control and the people row as note-coloured chips. The results stack of notes stays reachable, and a bottom action bar holds Add item and Share.
- **FORM:** grounded pick, "Ringgit notes", seed:2856b6947a67f1ad. Raises: split-flap (tabular figures that update in place, no layout shift); metro (person colour fields act as content, not trim).
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
