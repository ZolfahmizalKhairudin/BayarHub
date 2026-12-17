---
name: BayarHub
description: Split a bill at the table, one note per person.
colors:
  polymer-ground: "oklch(94% 0 0)"
  polymer-surface: "oklch(98.5% 0 0)"
  paper-white: "oklch(100% 0 0)"
  ink: "oklch(18% 0 0)"
  ink-muted: "oklch(39% 0 0)"
  ink-faint: "oklch(47.5% 0 0)"
  shell-black: "oklch(0% 0 0)"
  on-shell: "oklch(100% 0 0)"
  on-shell-muted: "oklch(77% 0 0)"
  hub-orange: "oklch(76% 0.164 64.5)"
  hub-orange-bright: "oklch(80% 0.155 67)"
  on-hub: "oklch(0% 0 0)"
  warn-amber: "oklch(55% 0.131 58)"
  warn-amber-deep: "oklch(43.7% 0.103 59)"
  warn-wash: "oklch(96% 0.03 79)"
  match-green: "oklch(47% 0.108 151)"
  disabled-grey: "oklch(87.6% 0.003 106)"
  disabled-ink: "oklch(52.8% 0 0)"
  polymer-line: "rgb(0 0 0 / 0.12)"
  line-strong: "rgb(0 0 0 / 0.5)"
  wash-1: "rgb(0 0 0 / 0.06)"
  wash-2: "rgb(0 0 0 / 0.1)"
  line-on-colour: "rgb(255 255 255 / 0.28)"
  note-blue: "oklch(50% 0.14 260)"
  note-green: "oklch(50% 0.12 151)"
  note-red: "oklch(50% 0.17 23)"
  note-orange: "oklch(50% 0.12 55)"
  note-teal: "oklch(50% 0.085 208)"
  note-purple: "oklch(50% 0.14 304)"
typography:
  display:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "clamp(38px, 11vw, 48px)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 125"
  headline:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.015em"
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 125"
  title:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 118"
  wordmark:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.015em"
  title-sm:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
  button:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
  button-md:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
  body:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    fontFeature: "'tnum' 1"
  label:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 650
  caption:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  micro:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 650
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  pill: "999px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "32px"
components:
  button-primary:
    backgroundColor: "{colors.hub-orange}"
    textColor: "{colors.on-hub}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.hub-orange-bright}"
  button-primary-disabled:
    backgroundColor: "{colors.disabled-grey}"
    textColor: "{colors.disabled-ink}"
  button-secondary:
    backgroundColor: "{colors.polymer-surface}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "52px"
  button-ghost:
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 8px"
    height: "52px"
  button-ghost-hover:
    backgroundColor: "{colors.wash-1}"
  button-md:
    typography: "{typography.button-md}"
    padding: "0 16px"
    height: "44px"
  icon-button:
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.md}"
    size: "44px"
  segmented-track:
    backgroundColor: "{colors.wash-1}"
    rounded: "{rounded.md}"
    padding: "4px"
  segmented-option-on:
    backgroundColor: "{colors.polymer-surface}"
    textColor: "{colors.ink}"
    rounded: "8px"
    height: "44px"
  person-chip:
    textColor: "{colors.paper-white}"
    rounded: "{rounded.md}"
    padding: "0 4px 0 16px"
    height: "44px"
  person-chip-add:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  owner-chip:
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  money-field:
    backgroundColor: "{colors.polymer-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "44px"
  money-field-big:
    height: "64px"
  select-field:
    backgroundColor: "{colors.polymer-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 34px 0 12px"
    height: "44px"
  preset:
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "44px"
  preset-on:
    backgroundColor: "{colors.hub-orange}"
    textColor: "{colors.on-hub}"
  rate-line:
    backgroundColor: "{colors.wash-1}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "4px 4px 4px 12px"
  rate-line-stale:
    backgroundColor: "{colors.warn-wash}"
  panel:
    padding: "16px 0 0"
  note:
    textColor: "{colors.paper-white}"
    rounded: "{rounded.lg}"
    padding: "16px 24px"
  note-conv:
    textColor: "{colors.paper-white}"
    rounded: "{rounded.xs}"
    padding: "2px 8px"
  mini-note:
    textColor: "{colors.paper-white}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
    height: "52px"
  shell-header:
    backgroundColor: "{colors.shell-black}"
    textColor: "{colors.on-shell}"
    rounded: "0 0 24px 24px"
    padding: "8px 16px 16px"
  logo-wordmark:
    textColor: "{colors.on-shell}"
    typography: "{typography.wordmark}"
  logo-hub-tab:
    backgroundColor: "{colors.hub-orange}"
    textColor: "{colors.on-hub}"
    rounded: "{rounded.xs}"
    padding: "3px 5px 4px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.md}"
    padding: "4px 4px 4px 16px"
    height: "52px"
  toast-action:
    textColor: "{colors.hub-orange}"
    rounded: "8px"
    padding: "0 12px"
    height: "44px"
  scan-row:
    textColor: "{colors.ink}"
    height: "52px"
  bottom-sheet:
    backgroundColor: "{colors.polymer-surface}"
    textColor: "{colors.ink}"
    rounded: "24px 24px 0 0"
---

# Design System: BayarHub

## Overview

**Creative North Star: "Every Person Is a Banknote"**

The split is read as money being handed over. Each diner owns one Malaysian note colour, taken from the RM1 to RM100 series, and that colour follows them everywhere: their chip in the people row, their mini note in the header strip, their chip on every item, and their full-bleed note in the results. The interface around them is neutral polymer grey under a black shell taken from the logo, with Hub Orange marking only what you act on, so the notes stay the only saturated surfaces on the screen.

Type is one family, Archivo, used at two widths. Expanded width (110 to 125%) sets amounts and denominations, the way a note's face prints its value. Normal width sets everything you read and type. Every number is tabular so totals update in place without the row shifting. The currency mark follows the receipt currency (RM, S$, Rp, ¥ and so on); the note colours stay the ringgit series whatever the currency.

The system refuses the white-card fintech default. Sections sit flat on the polymer ground under a hairline, not inside cards. Person colour is content, not trim: it fills notes and chips rather than sitting in a thin border or a dot. The brand lives in the shell: black, white type, and the orange "hub" tab of the logo. Underneath, the build runs on one OKLCH palette, alpha lines that blend into any ground, a 4px spacing scale, two control heights and a radius scale in which every nested corner is derived from its parent.

**Key Characteristics:**
- Six note colours, one per person, cycling in series order, all at one OKLCH lightness.
- Guilloche line work, drawn as SVG, on note surfaces only.
- Expanded-width tabular figures for every amount, with the symbol of the receipt currency.
- A sticky black shell, led by the Bayar/hub logo lockup, that keeps the grand total and a strip of mini notes pinned.
- Hub Orange with black text for the primary action and the current choice.
- Flat sections on the ground, divided by an alpha top rule.
- One-handed phone layout: 560px column, bottom action bar, two control heights (44px and 52px).

## Colors

True neutral greys carry the interface, the logo's black and orange carry the brand, and six banknote hues carry the people. Every solid colour is authored in OKLCH; every line and wash is black or white at an alpha.

### Primary: the logo pair
- **Shell Black** (oklch(0% 0 0)): the header shell, the app icon's ground. The one dark mass on the page.
- **Hub Orange** (oklch(76% 0.164 64.5), about #f7971e): the logo's "hub" tab, the primary button, the selected tax preset and quick-convert chip, the receipt tick, the scan progress fill, the toast's action label, text selection (45% `color-mix` in oklch), and the focus ring, caret and bill-name underline on the black shell. **Hub Orange Bright** (oklch(80% 0.155 67)) is its hover on pointer devices.
- **On Hub** (oklch(0% 0 0)): the only text colour allowed on Hub Orange (9.4:1; 10.9:1 on the hover).
- **On Shell** (oklch(100% 0 0)) and **On Shell Muted** (oklch(77% 0 0)): primary and secondary text on the shell.

### Secondary: the note series
- **RM1 Blue** (oklch(50% 0.14 260)), **RM5 Green** (oklch(50% 0.12 151)), **RM10 Red** (oklch(50% 0.17 23)), **RM20 Orange** (oklch(50% 0.12 55)), **RM50 Teal** (oklch(50% 0.085 208)), **RM100 Purple** (oklch(50% 0.14 304)): person colours, assigned by index in this order and repeating after six. Each is exposed as `--note-*` and passed to components as the local `--c` property. Every one carries white text at 5.6:1 or better. RM20 Orange is deep and brown-leaning; Hub Orange is light and bright, and the two never fill the same kind of surface.

### Tertiary: state
- **Warn Amber** (oklch(55% 0.131 58)) on **Warn Wash** (oklch(96% 0.03 79)), with **Warn Amber Deep** (oklch(43.7% 0.103 59)) for text on the wash (7.2:1): unassigned items, the alert that points to them, a stale or failed exchange rate, a receipt that does not add up, and the scan-failure icon.
- **Match Green** (oklch(47% 0.108 151)): text only, for the receipt check that adds up in the scan sheet. It sits below the note lightness so it never reads as a person's fill.

### Neutral
- **Polymer Ground** (oklch(94% 0 0)): page background, the bottom bar at 88%.
- **Polymer Surface** (oklch(98.5% 0 0)): fields, selects, sheets, the selected segment, the secondary button.
- **Paper White** (oklch(100% 0 0)): text on note colours, focused field fill, secondary hover.
- **Ink** (oklch(18% 0 0)), **Ink Muted** (oklch(39% 0 0)), **Ink Faint** (oklch(47.5% 0 0)): text, secondary text, hints, counts, field labels and prefixes. Ink also draws the focus ring, the field focus border and the toast.
- **Polymer Line** (rgb(0 0 0 / 0.12)): section rules, row dividers, field, preset and secondary-button borders, the bar's top edge.
- **Line Strong** (rgb(0 0 0 / 0.5)): the dashed add-person outline and the empty receipt tick.
- **Wash 1** (rgb(0 0 0 / 0.06)) and **Wash 2** (rgb(0 0 0 / 0.1)): the segmented well, the rate line and ghost hover; icon-button press, the progress track and the scrollbar thumb.
- **Line On Colour** (rgb(255 255 255 / 0.28)): the printed hairline on notes and mini notes.
- **Disabled Grey** (oklch(87.6% 0.003 106)) with **Disabled Ink** (oklch(52.8% 0 0)): the disabled primary button.

### Contrast
Text pairs pass: black on Hub Orange 9.4:1, Ink on Ground 15.8:1, Ink Faint on Ground 5.6:1, On Shell Muted on Shell Black 10.1:1, Hub Orange focus ring on Shell Black 9.4:1. Non-text UI falls short in two places, recorded here rather than hidden:
- Hub Orange against Polymer Ground is 1.87:1 (2.13:1 against Surface), under the 3:1 WCAG 1.4.11 asks of a component boundary or state. The primary button is identified by its black label. The selected tax preset and quick chip now also switch their border to Ink, which carries the state at 15.8:1; `aria-pressed` carries it programmatically.
- The disabled primary label is 3.66:1 on Disabled Grey, and that fill is 1.22:1 on Ground. Disabled controls are exempt, and the low contrast is the intended "not yet" reading.

### Named Rules
**The One Note Per Person Rule.** A person's colour is fixed by their position in the list and is the only colour that represents them; never assign a note colour to anything that is not a person.

**The Quiet Colour Rule.** Person colour appears as a dot (person chip, mini strip, owner pill, share image) and as a thin band on the result note. Surfaces stay neutral; a selected owner pill turns ink with a white tick. Hub Orange is the only large colour field. Destructive ghost buttons use `--danger: oklch(50% 0.17 25)`.

**The Hub Orange Rule.** Hub Orange marks the action and the current choice (the primary button, the selected preset and quick chip, the receipt tick, text selection, and focus and caret on the black shell), always with black text on it; never white text on orange (2.2:1), and never orange for a person, a state or decoration.

**The OKLCH Palette Rule.** Every solid colour is written in OKLCH, never HSL, so equal lightness looks equal. The six note colours all sit at L 50% and vary only hue and chroma, so no person reads heavier than another. Mixes use `color-mix(in oklch, …)`, and any gradient interpolates `in oklch` (for example `linear-gradient(90deg in oklch, …)`) so it does not go grey in the middle.

**The Alpha Line Rule.** Borders, dividers and washes are black or white at an alpha (rgb(0 0 0 / 0.12) for a line), never a solid hex grey, so they blend into whatever ground they sit on.

## Typography

**Display, Body and Label Font:** Archivo Variable (fallback system-ui, sans-serif), one family with a width axis. Amounts and headings set expanded; reading and input text set at normal width.

Tabular numerals are on at the root, so every figure aligns and updates in place.

### Hierarchy
- **Display** (800, clamp(38px, 11vw, 48px), line-height 1.05, -0.02em, width 125%): the grand total in the shell. One per screen.
- **Headline** (800, 32px, line-height 1, -0.015em, width 125%): each note's total.
- **Title** (800, 22px, -0.01em, width 118%): the results heading; sheet headings use 20px at width 115%.
- **Wordmark** (800, 19px, line-height 1, -0.015em, normal width): the logo lockup in the shell.
- **Title Small** (700, 16px): section headings, optionally led by an 18px line icon in Ink Faint.
- **Button** (700, 16px) and **Button Medium** (700, 15px): the two button sizes.
- **Body** (600 to 700, 16px): names, item names, money inputs, selects. 16px is the floor for any input, so iOS never zooms on focus. Explanatory prose (empty state, scan lead and failure text) runs 14 to 15px at regular weight, line-height 1.45.
- **Label** (650, 14px): owner chips, presets, line totals, note breakdown lines, the toast.
- **Caption** (600, 13px): counts, hints, field labels, meta lines, warn text.
- **Micro** (650, 12px): the name on a mini note, the smallest text in the system.

Secondary amounts set expanded but lighter: the mini note total (800, 15px, width 112%), the converted grand total (700, 15px, width 110%), the converted pill on a note (700, 14px, width 110%) and scanned prices (700, width 110%).

The currency mark is the receipt currency's symbol, set at 0.42em of its amount, 700, raised 0.9em, so the figure carries the weight. Long figures shrink in place: past 9 characters the figure drops to 0.78em (`.long`), past 12 to 0.62em (`.xlong`).

### Named Rules
**The Two Widths Rule.** Money is expanded (110 to 125%), words are normal width. Do not set prose or labels expanded, and do not set an amount at normal width where it is the focus of its row.

**The Matched Stroke Rule.** An icon's stroke matches the weight of the text beside it: 2.5 next to 700 and heavier text (buttons, person chips, owner chips, sheet headings, the converted total, the receipt tick), 2.25 next to 600 text (the alert, scan failure), and 2 for an icon standing on its own (icon buttons, the bare default).

## Layout

A single centred column, max 560px, with 16px side padding (`--pad`, which is `--s-4`). All spacing comes from one 4px scale: `--s-1` 4px, `--s-2` 8px, `--s-3` 12px, `--s-4` 16px, `--s-5` 24px, `--s-6` 32px. The content stack and section padding use 16px; rows inside sections 12px; chips, owners, strip items, button rows and the bar 8px; tight icon gaps 4px. The only off-scale values are 2px hairline gaps in stacked label/value pairs and the 3px logo gap.

Every control is one of two heights: `--h-md` 44px (chips, owner chips, fields, selects, presets, segment options, icon buttons, medium buttons, the toast action) and `--h-lg` 52px (large buttons, mini notes, scan rows, the toast). The big money field (64px) is the one exception.

Sections are flat: a 1px Polymer Line top rule and 16px top padding, no fill or side inset. Section heading rows are 44px tall with 8px below; a ghost action at the end of a heading row pulls 8px past the edge so its label aligns with the content. Notes stack 12px apart. The Currency section sets its two selects in a two-column grid with 12px gap, and paired actions (Scan receipt, Upload photo) sit in a two-column `.btn-row` with 8px gap.

Horizontal scrollers (the mini-note strip, the quick-convert row) bleed to the screen edge with negative `--pad` margins, hide their scrollbar, and snap to start with `--pad` scroll padding; items sit 8px apart.

The shell header is sticky and scrolls up until only the grand total and the mini-note strip remain pinned. A fixed bottom action bar (52px control plus 12px padding each side, plus safe-area inset) holds the secondary and primary actions; the page reserves that height plus 24px. The toast floats 12px above the bar. Full-height surfaces use dynamic viewport units: the body and app are `min-height: 100dvh`, sheets cap at 85dvh, the scan list at 38dvh. There are no breakpoints: wider viewports keep the 560px column.

### Named Rules
**The One Scale Rule.** Spacing is a `--s-*` step and control height is `--h-md` or `--h-lg`; a new value outside those scales needs a reason written next to it.

**The Dynamic Viewport Rule.** Full-height layouts use `100dvh` (or `dvh` fractions), never `100vh`, which breaks under Safari's collapsing toolbars.

## Elevation & Depth

Mostly flat and tonal: sections, fields and the mini strip sit on the ground with no shadow. Shadow is reserved for things that are physically lifted.

**Shadow Vocabulary**
- Shell: `0 6px 18px -8px rgb(0 0 0 / 0.5)`, the header lip over scrolling content.
- Note: `0 2px 4px rgb(0 0 0 / 0.12), 0 10px 20px -12px color-mix(in oklch, var(--c) 70%, black)`, a contact shadow plus a coloured drop in the note's own hue.
- Person chip: `0 1px 2px rgb(0 0 0 / 0.2)`, a neutral contact shadow; on focus it becomes a 2.5px Surface gap and a 2px ring in the person's colour.
- Mini note: `inset 0 0 0 1px rgb(255 255 255 / 0.28)`, a printed hairline, not a lift.
- Selected segment: `0 1px 3px rgb(0 0 0 / 0.18)`.
- Toast: `0 8px 24px -8px rgb(0 0 0 / 0.4)`, on an Ink fill.
- Bottom bar: no shadow; Polymer Ground at 88% with a 12px backdrop blur and a 1px top line.

### Named Rules
**The Only Notes Are Lifted Rule.** Sections, fields and mini notes stay flat, and person chips carry only a 1px neutral contact shadow; coloured shadow belongs to notes alone.

**The Lighter Surface Rule.** The app ships light only. If a dark mode is added, depth comes from lighter surfaces stacked on a dark ground, not from shadows, which barely show on dark.

## Shapes

Soft, banknote-like corners on one scale: `--r-xs` 4px (the logo's "hub" tab, the converted pill), `--r-sm` 8px (mini notes, the receipt thumbnail), `--r-md` 12px (buttons, icon buttons, person chips, fields, selects, presets, the segmented well, the rate line, warn rows, the alert, the toast), `--r-lg` 16px (notes), `--r-xl` 24px (the shell's lower and the sheet's upper corners) and `--r-pill` (owner chips, the progress track).

Each note carries an inner hairline frame (1px Line On Colour, inset 6px), the printed border of a real note. The note breakdown is separated by a dashed white rule at 45%, like a tear line; the add-person chip uses a dashed Line Strong outline for the same unfinished-edge reading.

### Named Rules
**The Nested Radius Rule.** An inner corner is the outer radius minus the padding between them, written as a `calc()` so it follows the tokens: segment option and chip remove button `calc(var(--r-md) - var(--s-1))` (8px), the rate line's icon button the same, the toast's action button the same, and the note's inner frame and focus outline `calc(var(--r-lg) - 6px)` (10px).

## Components

### Logo lockup
The brand mark, top left of the shell and on the app icon. "Bayar" in On Shell, then a 3px gap, then "hub" in On Hub on a Hub Orange tab (padding 3px 5px 4px, 4px radius), both in Wordmark type. Exposed as one `role="img"` labelled "BayarHub".

### Buttons
One `.btn` base with two sizes and four looks. Large is the default: 52px, padding 0 24px, 12px radius, 700 16px, 8px gap to an optional 18px icon. `.md` is 44px, padding 0 16px, 700 15px. Press scales to 0.97 on every look; hover is gated behind `(hover: hover)`.
- **Primary:** Hub Orange fill, black text. Hover Hub Orange Bright; disabled Disabled Grey with Disabled Ink.
- **Secondary:** Polymer Surface fill, 1.5px Polymer Line border, Ink text. Hover Paper White.
- **Ghost:** transparent, Ink text, 8px side padding; hover Wash 1. `.start` drops the side padding and left-aligns (the "Item" add row).
- **Danger:** a modifier on ghost for destructive actions; the label and icon turn red. The Items heading's **Clear all** is `btn ghost md danger` with a trash icon, and it is always undoable through the toast. The red currently borrows `--note-red`, which The One Note Per Person Rule forbids; it is recorded as drift, not as a token, until a dedicated danger colour exists.
- **Layout helpers:** `.grow` flexes to fill the bar, `.full` spans the sheet, `.btn-row` sets two buttons in equal columns with 8px gap.
- **Icon button:** 44px square, 12px radius, transparent, Ink Muted. Press Wash 2; disabled 30% opacity. On the shell it uses On Shell and white alpha tints. The refresh icon spins (900ms linear) while a rate loads.
- **Link button:** 600 underlined at 3px offset, 44px tall.

### Segmented control
The By item / Equally switch. A Wash 1 well with 4px padding and 12px radius holds two 44px options at an 8px nested radius; the active one becomes Polymer Surface with Ink text and a 1px shadow.

### Person chips
The people row. Each person is a filled chip in their note colour, 44px tall, 12px radius, holding an inline-editable name (700 16px white, sized to its content) and a 36px remove button in white at 85% at an 8px nested radius. The add chip is transparent with a 1.5px dashed Line Strong outline and a leading plus, 700 15px.

### Owner chips
Who had this item. Pill, 44px tall, 0 16px padding, 650 14px. Off: transparent with a 1.5px outline in the person's colour at 55% and text in that colour. On: filled with the person's colour, white text, and a check that swaps in (see Icon swap). The "All" chip uses Ink as its colour. Press scales to 0.96; hover tints 8%.

### Icon swap
`.swap-ico` brings a check in and out instead of popping it: the outgoing icon fades, scales to 0.6 and blurs to 4px while its width collapses; the incoming one resolves from the same blur. Used on owner chips and the receipt ticks.

### Fields
- **Money field:** Polymer Surface fill, 1.5px Polymer Line border, 44px tall, 12px radius; the currency symbol or "%" prefix in Ink Faint 600 14px, value right-aligned at 600 16px. Focus swaps the fill to Paper White and the border to Ink. The big variant is 64px with an 800 30px value at width 118%.
- **Select field:** a Caption label in Ink Faint above a 44px select with the same fill, border, radius and focus, 650 16px, and a 16px drawn chevron at 2.25 stroke.
- **Bill name (on the shell):** 600 18px On Shell, no border until focus, then a 1.5px dashed Hub Orange underline with a Hub Orange caret.

### Presets and quick chips
Tax presets are equal-width 44px buttons with a 1.5px Polymer Line outline and 12px radius, 650 14px Ink Muted; the selected one fills Hub Orange with black text and an Ink border. The same preset style, unflexed with 0 16px padding, forms the quick-convert row of currency codes.

### Edge-faded scrollers
The mini-note strip and the quick-convert row are `.fade-x` carousels. A mask (`linear-gradient(90deg, transparent, black var(--fade-l) calc(100% - var(--fade-r)), transparent)`) fades the edges, and only the side with more content fades: a hook toggles `data-more-l` and `data-more-r`, which animate the registered `--fade-l` / `--fade-r` properties from 0 to 15% over 200ms.

### Sections
Flat on Polymer Ground under a 1px Polymer Line top rule. Heading row: Title Small (with an optional icon and count) on the left, a caption hint or a ghost action on the right.

### Rate line
Under the quick row when a conversion is on: Wash 1 fill, 12px radius, padding 4px 4px 4px 12px, a 700 15px rate over a caption date and source in Ink Faint, and a refresh icon button at the 8px nested radius. Stale and error states switch to Warn Wash with Warn Amber Deep caption text.

### Notes (signature)
One per person, in the results. The full card fills with the person's note colour and white text, with guilloche line work behind: interfering sine bands (white at 13%, 0.55 stroke) and nested epitrochoid rosettes in the top right (white at 24%, 0.6 stroke), seeded per person. Then the inner hairline frame and the coloured drop shadow. Padding 16px 24px, min height 108px. The face shows the name (700 17px) top left, the total (Headline) right, an optional converted pill under the total (black at 16% behind white at 92%, 4px radius, prefixed "≈"), and a meta line with a chevron below. Tapping it reveals the breakdown under a dashed rule. Focus draws a white outline inset 6px at the 10px nested radius.

### Mini notes
The header strip: one small note per person, min 92 by 52px, padding 8px 12px, 8px radius, filled in the person's colour with a white inset hairline, name in Micro over the total at 800 15px width 112%. No guilloche. Each links to its full note.

### Shell
Sticky Shell Black header with the logo lockup and history button, the editable bill name, the grand total in Display, a meta line in On Shell Muted, the converted total when a conversion is on, and the mini-note strip. Inside the shell, focus rings and the caret switch from Ink to Hub Orange.

### Unassigned warning
An item row with an unassigned dish switches to Warn Wash with a 1.5px Warn Amber border at 45% and 12px radius, bleeding 8px past the column; a results alert in the same treatment (padding 12px 16px) scrolls to it.

### Toast
An Ink bar, 52px tall, 12px radius, 650 14px Paper White, floating 12px above the bottom bar and rising 8px in over 280ms. When it carries an action (the **Undo** after Clear all), the action is a 44px button inset 4px at the 8px nested radius: white 14% fill, Hub Orange 750 label. Without an action the right padding matches the left (16px).

### Receipt scan sheet
A bottom sheet opened from Scan receipt (camera) or Upload photo. While reading: a 72 by 96px thumbnail of the photo at 8px radius with `mix-blend-mode: multiply`, so the white receipt paper drops into the sheet, beside a status line and an 8px Hub Orange progress bar on a Wash 2 pill track. On failure: a Warn Amber icon, explanation and a full-width primary retry. On success: a lead line, a scrollable list of 52px rows (each a 24px tick that fills Hub Orange with an Ink border when kept; unticked rows strike through in Ink Faint), a summary list where a matching total reads Match Green and a mismatch Warn Amber Deep, and a two-column action row (secondary retake, primary add). Blank scanned lines are dropped before the list renders.

### Bottom sheet
History and scan: a native dialog anchored to the bottom, Polymer Surface, 24px top corners, max 85dvh, over a black scrim at 50%, rising from 40% over 340ms.

### Named Rules
**The Guilloche Stays On The Note Rule.** Line work belongs to full note surfaces only; never use it on mini notes, chips, the page, the header or sections.

**The Blurred Swap Rule.** When one icon replaces another, the outgoing icon fades with a 4px blur (`filter: blur(4px)`) rather than cutting; reuse `.swap-ico`.

**The Faded Edge Rule.** Horizontal carousels fade their edges with a mask that runs to 15% and from 85%, and only on the side that has more to scroll; reuse `.fade-x`.

**The Multiply Product Rule.** A photo or product shot on a white background sits on the page with `mix-blend-mode: multiply`, so the white disappears instead of drawing a box.

## Do's and Don'ts

### Do:
- **Do** give every person exactly one note colour, in series order (blue, green, red, orange, teal, purple), and use it for their chip, mini note, owner chips and note.
- **Do** set every amount in Archivo at 110 to 125% width with tabular figures, with the receipt currency's symbol at 0.42em.
- **Do** let long figures shrink in place (0.78em past 9 characters, 0.62em past 12) rather than wrap.
- **Do** build every control at `--h-md` (44px) or `--h-lg` (52px), and keep inputs at 16px or more.
- **Do** take every gap and padding from `--s-1` to `--s-6` (4, 8, 12, 16, 24, 32px).
- **Do** use `.btn` with a look (primary, secondary, ghost, danger) and `.md` for the smaller size, and pair actions with `.btn-row`.
- **Do** write nested radii as `calc(outer - padding)`.
- **Do** write colours in OKLCH, lines and washes as rgb alpha, and gradients and mixes `in oklch`.
- **Do** match icon stroke to adjacent text weight: 2.5 beside 700+, 2.25 beside 600, 2 on its own.
- **Do** make destructive bulk actions undoable from the toast.
- **Do** keep sections flat (1px Polymer Line top rule, no fill, no shadow) and reserve lift for notes, the shell, and transient layers.
- **Do** use Warn Amber on Warn Wash as the single treatment for things that need attention, including stale rates and receipts that do not add up.
- **Do** gate hover styles behind `(hover: hover)` and honour reduced motion.

### Don't:
- **Don't** use a note colour for anything that is not a person, including success, links or decoration.
- **Don't** draw guilloche line work outside a full note.
- **Don't** add an accent beyond Hub Orange, or a white-card fintech look.
- **Don't** put white text on Hub Orange; it takes black only.
- **Don't** set body text or labels in the expanded width.
- **Don't** hard-code "RM"; the mark comes from the receipt currency.
- **Don't** let an amount change width as it updates; keep figures tabular.
- **Don't** use solid hex greys for borders, or HSL for any colour.
- **Don't** use `100vh`; use `100dvh`.
- **Don't** show depth in a dark theme with shadows; lighten the surface instead.
- **Don't** pop an icon swap or hard-cut a scroller's edge; blur the swap and mask the edge.
