---
name: BayarHub
description: Split a bill at the table, one note per person.
colors:
  polymer-ground: "#ebebea"
  polymer-surface: "#fafaf9"
  polymer-line: "#d3d3d1"
  segment-track: "#dcdcda"
  ink: "#111111"
  ink-muted: "#444444"
  ink-faint: "#5c5c5c"
  shell-black: "#000000"
  action-ink: "#111111"
  on-shell: "#ffffff"
  on-shell-muted: "#b4b4b4"
  hub-orange: "#f7971d"
  hub-orange-bright: "#ffa83d"
  on-hub: "#000000"
  disabled-grey: "#d6d6d4"
  disabled-ink: "#6b6b6b"
  warn-amber: "#a85a00"
  warn-amber-deep: "#7a4100"
  warn-wash: "#fdf0dc"
  note-blue: "#2a59a8"
  note-green: "#2b7d47"
  note-red: "#b8343a"
  note-orange: "#a85915"
  note-teal: "#14707b"
  note-purple: "#64398f"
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
  body:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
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
  tab: "5px"
  xs: "6px"
  mini: "8px"
  r-sm: "10px"
  chip: "12px"
  r: "14px"
  note: "16px"
  shell: "22px"
  pill: "999px"
spacing:
  xs: "4px"
  tight: "6px"
  sm: "8px"
  gap: "10px"
  stack: "14px"
  pad: "16px"
components:
  button-primary:
    backgroundColor: "{colors.hub-orange}"
    textColor: "{colors.on-hub}"
    rounded: "{rounded.r}"
    padding: "0 20px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.hub-orange-bright}"
  button-primary-disabled:
    backgroundColor: "{colors.disabled-grey}"
    textColor: "{colors.disabled-ink}"
  button-secondary:
    backgroundColor: "{colors.polymer-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "0 20px"
    height: "52px"
  segmented-track:
    backgroundColor: "{colors.segment-track}"
    rounded: "{rounded.chip}"
    padding: "4px"
  segmented-option-on:
    backgroundColor: "{colors.polymer-surface}"
    textColor: "{colors.ink}"
    rounded: "9px"
    height: "44px"
  person-chip:
    textColor: "#ffffff"
    rounded: "{rounded.chip}"
    padding: "0 4px 0 16px"
    height: "46px"
  person-chip-add:
    textColor: "{colors.action-ink}"
    rounded: "{rounded.chip}"
    padding: "0 16px"
    height: "46px"
  owner-chip:
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "40px"
  money-field:
    backgroundColor: "{colors.polymer-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r-sm}"
    padding: "0 12px"
    height: "44px"
  money-field-big:
    height: "64px"
  select-field:
    backgroundColor: "{colors.polymer-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r-sm}"
    padding: "0 34px 0 12px"
    height: "48px"
  preset-on:
    backgroundColor: "{colors.hub-orange}"
    textColor: "{colors.on-hub}"
    rounded: "{rounded.r-sm}"
    height: "44px"
  rate-line:
    textColor: "{colors.ink}"
    rounded: "{rounded.r-sm}"
    padding: "8px 4px 8px 12px"
  rate-line-stale:
    backgroundColor: "{colors.warn-wash}"
  panel:
    padding: "16px 0 6px"
  note:
    textColor: "#ffffff"
    rounded: "{rounded.note}"
    padding: "18px 20px 16px"
  note-conv:
    textColor: "#ffffff"
    rounded: "{rounded.xs}"
    padding: "3px 8px"
  mini-note:
    textColor: "#ffffff"
    rounded: "{rounded.mini}"
    padding: "6px 10px"
    height: "48px"
  shell-header:
    backgroundColor: "{colors.shell-black}"
    textColor: "{colors.on-shell}"
    rounded: "0 0 22px 22px"
    padding: "8px 16px 14px"
  logo-wordmark:
    textColor: "{colors.on-shell}"
    typography: "{typography.wordmark}"
  logo-hub-tab:
    backgroundColor: "{colors.hub-orange}"
    textColor: "{colors.on-hub}"
    rounded: "{rounded.tab}"
    padding: "3px 5px 4px"
---

# Design System: BayarHub

## Overview

**Creative North Star: "Every Person Is a Banknote"**

The split is read as money being handed over. Each diner owns one Malaysian note colour, taken from the RM1 to RM100 series, and that colour follows them everywhere: their chip in the people row, their mini note in the header strip, their chip on every item, and their full-bleed note in the results. The interface around them is neutral polymer grey under a black shell taken from the logo, with Hub Orange marking only what you act on, so the notes stay the only saturated surfaces on the screen.

Type is one family, Archivo, used at two widths. Expanded width (110 to 125%) sets amounts and denominations, the way a note's face prints its value. Normal width sets everything you read and type. Every number is tabular so totals update in place without the row shifting. The currency mark follows the receipt currency (RM, S$, Rp, ¥ and so on); the note colours stay the ringgit series whatever the currency.

The system refuses the white-card fintech default. Sections sit flat on the polymer ground under a hairline, not inside cards. Person colour is content, not trim: it fills notes and chips rather than sitting in a thin border or a dot. The brand lives in the shell: black, white type, and the orange "hub" tab of the logo.

**Key Characteristics:**
- Six note colours, one per person, cycling in series order.
- Guilloche line work, drawn as SVG, on note surfaces only.
- Expanded-width tabular figures for every amount, with the symbol of the receipt currency.
- A sticky black shell, led by the Bayar/hub logo lockup, that keeps the grand total and a strip of mini notes pinned.
- Hub Orange with black text for the primary action and the current choice.
- Flat sections on the ground, divided by a top rule.
- One-handed phone layout: 560px column, bottom action bar, 44px minimum targets.

## Colors

True neutral greys carry the interface, the logo's black and orange carry the brand, and six banknote hues carry the people.

### Primary: the logo pair
- **Shell Black** (#000000): the header shell, the app icon's ground. The one dark mass on the page. Hover target for text actions.
- **Hub Orange** (#f7971d): the logo's "hub" tab, the primary button, the selected tax preset and quick-convert chip, text selection (45% mix), and the focus ring, caret and bill-name focus underline on the black shell. **Hub Orange Bright** (#ffa83d) is its hover on pointer devices.
- **On Hub** (#000000): the only text colour allowed on Hub Orange (9.4:1; 10.9:1 on the hover).
- **On Shell** (#ffffff) and **On Shell Muted** (#b4b4b4): primary and secondary text on the shell, including the "Bayar" wordmark, the grand total and the converted total.
- **Action Ink** (#111111): focus rings (2.5px outline, 2px offset) and the text caret off the shell, field focus borders, the dashed add-person chip, and text-coloured actions (add rows, link buttons, the "open" tag in history).

### Secondary: the note series
- **RM1 Blue** (#2a59a8), **RM5 Green** (#2b7d47), **RM10 Red** (#b8343a), **RM20 Orange** (#a85915), **RM50 Teal** (#14707b), **RM100 Purple** (#64398f): person colours, assigned by index in this order and repeating after six. Each is exposed as `--note-*` and passed to components as the local `--c` property. Every one carries white text at 4.5:1 or better. RM20 Orange is deep and brown-leaning; Hub Orange is light and bright, and the two never fill the same kind of surface.

### Tertiary: warning
- **Warn Amber** (#a85a00) on **Warn Wash** (#fdf0dc), with **Warn Amber Deep** (#7a4100) for body text on the wash: unassigned items, the alert that points to them, and a stale or failed exchange rate. The only state colour; there is no success green, because the note green belongs to a person.

### Neutral
- **Polymer Ground** (#ebebea): page background, the bottom bar at 88%.
- **Polymer Surface** (#fafaf9): field and select fills, the history sheet, the selected segment, the secondary button. The rate line is Surface with 5% Ink mixed in.
- **Polymer Line** (#d3d3d1): section top rules, row dividers, field and preset borders, the bar's top edge, the scrollbar thumb.
- **Segment Track** (#dcdcda): the segmented control's well.
- **Ink** (#111111), **Ink Muted** (#444444), **Ink Faint** (#5c5c5c): text, secondary text, hints, counts, field labels and prefixes.
- **Disabled Grey** (#d6d6d4) with **Disabled Ink** (#6b6b6b): the disabled primary button.

### Contrast
Text pairs pass: black on Hub Orange 9.4:1, Ink on Ground 15.8:1, Ink Faint on Ground 5.6:1, On Shell Muted on Shell Black 10.1:1, Hub Orange focus ring on Shell Black 9.4:1, Action Ink focus ring on Ground 15.8:1. Non-text UI falls short in two places, recorded here rather than hidden:
- Hub Orange against Polymer Ground is 1.87:1 (2.14:1 against Surface), under the 3:1 WCAG 1.4.11 asks of a component boundary or state. The primary button is identified by its black label, so its edge is not load-bearing. The selected tax preset and quick chip are not: the fill change is the visual state signal, and the unselected chip's 1.5px Polymer Line border is itself only 1.26:1 on Ground. State is exposed to assistive tech through `aria-pressed`; the visual cue is weak for low-vision users.
- The disabled primary label is 3.66:1 on Disabled Grey, and that fill is 1.22:1 on Ground. Disabled controls are exempt, and the low contrast is the intended "not yet" reading.

### Named Rules
**The One Note Per Person Rule.** A person's colour is fixed by their position in the list and is the only colour that represents them; never assign a note colour to anything that is not a person.

**The Colour Is Content Rule.** Person colour fills the surface (the note, the mini note, the person chip, the selected owner chip) rather than tinting a border or a dot. Unselected owner chips may show it as a 55% outline and text, and fill on selection.

**The Hub Orange Rule.** Hub Orange marks the action and the current choice (the primary button, the selected preset and quick chip, text selection, and focus and caret on the black shell), always with black text on it; never white text on orange (2.2:1), and never orange for a person, a state or decoration.

## Typography

**Display, Body and Label Font:** Archivo Variable (fallback system-ui, sans-serif), one family with a width axis. Amounts and headings set expanded; reading and input text set at normal width.

Tabular numerals are on at the root, so every figure aligns and updates in place.

### Hierarchy
- **Display** (800, clamp(38px, 11vw, 48px), line-height 1.05, -0.02em, width 125%): the grand total in the shell. One per screen.
- **Headline** (800, 32px, line-height 1, -0.015em, width 125%): each note's total.
- **Title** (800, 22px, -0.01em, width 118%): the results heading; the sheet heading uses 20px at width 115%.
- **Wordmark** (800, 19px, line-height 1, -0.015em, normal width): the logo lockup in the shell, "Bayar" in white and "hub" in black on its orange tab.
- **Title Small** (700, 16px): section headings, optionally led by an 18px line icon in Ink Faint.
- **Body** (500 to 700, 16px): names, item names, money inputs, selects. 16px is the floor for any input, so iOS never zooms on focus.
- **Label** (650, 14px): owner chips, presets, line totals, note breakdown lines.
- **Caption** (600, 13px): counts, hints, field labels, meta lines, warn text.
- **Micro** (650, 12px): the name on a mini note, the smallest text in the system.

Secondary amounts set expanded but lighter: the mini note total (800, 15px, width 112%), the converted grand total (700, 15px, width 110%) and the converted pill on a note (700, 14px, width 110%).

The currency mark is the receipt currency's symbol, set at 0.42em of its amount, 700, raised 0.9em, so the figure carries the weight. Long figures shrink in place: past 9 characters the figure drops to 0.78em (`.long`), past 12 to 0.62em (`.xlong`), so rupiah and dong totals fit without wrapping.

### Named Rules
**The Two Widths Rule.** Money is expanded (110 to 125%), words are normal width. Do not set prose or labels expanded, and do not set an amount at normal width where it is the focus of its row.

## Layout

A single centred column, max 560px, with 16px side padding (`--pad`). Content is a vertical stack with 14px gaps. Sections are flat: a 1px Polymer Line top rule and 16px 0 6px padding, no fill or side inset. Rows inside are separated by 1px Polymer Line dividers. The notes stack with 10px gaps. The Currency section sets its two selects in a two-column grid with 10px gap.

Horizontal scrollers (the mini-note strip, the quick-convert row) bleed to the screen edge with negative `--pad` margins, hide their scrollbar, and snap to start with `--pad` scroll padding; items sit 6px apart.

The shell header is sticky and scrolls up until only the grand total and the mini-note strip remain pinned; the logo row and bill name scroll away. Tapping a mini note jumps to that person's note (scroll margin 170px clears the shell). A fixed bottom action bar (76px including padding, plus safe-area inset) holds the secondary and primary actions; the page reserves that height plus 24px. Safe-area insets are respected at top and bottom. There are no breakpoints: wider viewports keep the 560px column.

Every tappable target is at least 44px; person chips are 46px, owner chips 40px tall with 8px gaps, selects 48px, primary actions 52px.

## Elevation & Depth

Mostly flat and tonal: sections, fields and the mini strip sit on the ground with no shadow. Shadow is reserved for things that are physically lifted.

**Shadow Vocabulary**
- Shell: `0 6px 18px -8px rgb(0 0 0 / 0.5)`, the header lip over scrolling content.
- Note: `0 2px 4px rgb(18 38 43 / 0.12), 0 10px 20px -12px color-mix(in oklab, var(--c) 70%, black)`, a contact shadow plus a coloured drop in the note's own hue.
- Person chip: `0 1px 2px rgb(18 38 43 / 0.2)`, a neutral contact shadow; on focus it becomes a 2.5px Surface gap and a 2px ring in the person's colour.
- Mini note: `inset 0 0 0 1px rgb(255 255 255 / 0.22)`, a printed hairline, not a lift.
- Selected segment: `0 1px 3px rgb(18 38 43 / 0.18)`.
- Toast: `0 8px 24px -8px rgb(0 0 0 / 0.4)`, on an Ink fill.
- Bottom bar: no shadow; Polymer Ground at 88% with a 12px backdrop blur and a 1px top line.

### Named Rules
**The Only Notes Are Lifted Rule.** Sections, fields and mini notes stay flat, and person chips carry only a 1px neutral contact shadow; coloured shadow belongs to notes alone.

## Shapes

Soft, banknote-like corners on one scale: 5px for the logo's "hub" tab, 6px for the converted pill, 8px for mini notes, 9px for the segment option and chip remove button, 10px for fields, selects, presets, the rate line and warn rows, 12px for person chips, the segment well, icon buttons and the toast, 14px for buttons and the app icon, 16px for notes, 22px for the shell's lower and the sheet's upper corners, and full round for owner chips. Each note carries an inner hairline frame (1px white at 28% opacity, inset 6px, radius 11px), the printed border of a real note. The note breakdown is separated by a dashed white rule at 45% opacity, like a tear line; the add-person chip uses a dashed outline for the same unfinished-edge reading.

## Components

### Logo lockup
The brand mark, top left of the shell and on the app icon. "Bayar" in On Shell, then a 3px gap, then "hub" in On Hub on a Hub Orange tab (padding 3px 5px 4px, 5px radius), both in Wordmark type. Exposed as one `role="img"` labelled "BayarHub". The app icon (`public/icon.svg`) stacks the same pair on a black 14px-radius tile: "Bayar" in white above a 46 by 22 orange tab with "hub" in black.

### Buttons
Solid and thumb-sized. Height 52px, padding 0 20px, radius 14px, 700 16px with an optional 20px line icon at 8px gap.
- **Primary:** Hub Orange fill, black text, flexes to fill the bar. Hover (pointer devices only) brightens to Hub Orange Bright; press scales to 0.97; disabled turns Disabled Grey with Disabled Ink text.
- **Secondary:** Polymer Surface fill, 1.5px Polymer Line border, Ink text.
- **Icon button:** 44px square, radius 12px, transparent, Ink Muted. Press tints 8% ink; disabled 30% opacity. On the shell it uses On Shell and a white 12% press tint. The refresh icon spins (900ms linear) while a rate loads.
- **Text actions:** add rows are 700 15px Action Ink with a leading icon; link buttons are 600 underlined at 3px offset. Hover (pointer only) darkens to Shell Black.

### Segmented control
The By item / Equally switch. A Segment Track well with 4px padding and 12px radius holds two 44px options; the active one becomes Polymer Surface with Ink text and a 1px shadow.

### Person chips
The people row. Each person is a filled chip in their note colour, 46px tall, radius 12px, holding an inline-editable name (700 16px white, sized to its content) and a 36px remove button in white at 85%. The add chip is transparent with a 1.5px dashed Action Ink outline at 55% and a leading plus, 700 15px.

### Owner chips
Who had this item. Pill, 40px tall, 0 14px padding, 650 14px. Off: transparent with a 1.5px outline in the person's colour at 55% and text in that colour. On: filled with the person's colour, white text. The "All" chip uses Ink as its colour. Press scales to 0.96; hover (pointer only) tints 8%.

### Fields
- **Money field:** Polymer Surface fill, 1.5px Polymer Line border, 44px tall, 10px radius; the currency symbol or "%" prefix in Ink Faint 600 14px, value right-aligned at 600 16px. Focus swaps the fill to white and the border to Action Ink. The big variant (equal amount) is 64px with an 800 30px value at width 118%.
- **Select field:** a Caption label in Ink Faint above a 48px select with the same fill, border, radius and focus as the money field, 650 16px, and a 16px drawn chevron at the right.
- **Bill name (on the shell):** 600 18px On Shell, no border until focus, then a 1.5px dashed Hub Orange underline with a Hub Orange caret.

### Presets and quick chips
Tax presets are equal-width 44px buttons with a 1.5px Polymer Line outline and 10px radius, 650 14px Ink Muted; the selected one fills Hub Orange with black text. The same preset style, unflexed with 0 14px padding, forms the quick-convert row of currency codes, which scrolls horizontally. See Contrast: the selected fill is under 3:1 against the ground.

### Sections
Flat on Polymer Ground under a 1px Polymer Line top rule. Heading row: Title Small (with an optional icon and count) on the left, a caption hint on the right.

### Rate line
Under the quick row when a conversion is on: Surface mixed with 5% Ink (a neutral grey tint), 10px radius, a 700 15px rate ("1 MYR = … SGD") over a caption date and source in Ink Faint, and a refresh icon button. Stale (offline cache) and error states switch to Warn Wash with Warn Amber Deep caption text.

### Notes (signature)
One per person, in the results. The full card fills with the person's note colour and white text, with guilloche line work behind: 34 interfering sine bands (white at 13%, 0.55 stroke) and three nested epitrochoid rosettes of 7 to 10 petals in the top right (white at 24%, 0.6 stroke), seeded per person and sized with slice geometry so the rosette never stretches. Then the inner hairline frame and the coloured drop shadow. The face shows the name (700 17px) top left, the total (Headline) right, an optional converted pill under the total (black at 16% behind white at 92%, 6px radius, prefixed "≈"), and a meta line with a chevron below. Tapping it reveals the breakdown (items, then tax) under a dashed rule. Focus draws a white outline inset 4px.

### Mini notes
The header strip: one small note per person, min 92 by 48px, radius 8px, filled in the person's colour with a white inset hairline, name in Micro over the total at 800 15px width 112%. No guilloche. Each links to its full note.

### Shell
Sticky Shell Black header with the logo lockup and history button, the editable bill name, the grand total in Display, a meta line in On Shell Muted, the converted total (700 15px width 110% with a swap icon) when a conversion is on, and the mini-note strip. Inside the shell, focus rings and the caret switch from Action Ink to Hub Orange, since near-black would vanish on black.

### Unassigned warning
An item row with an unassigned dish switches to Warn Wash with a 1.5px Warn Amber border at 45% and 10px radius, bleeding 8px past the column; a results alert in the same treatment scrolls to it.

### Bottom sheet
The saved-bills history: a native dialog anchored to the bottom, Polymer Surface, 22px top corners, max 85dvh, over a black scrim at 50%.

### Named Rules
**The Guilloche Stays On The Note Rule.** Line work belongs to full note surfaces only; never use it on mini notes, chips, the page, the header or sections.

## Do's and Don'ts

### Do:
- **Do** give every person exactly one note colour, in series order (blue, green, red, orange, teal, purple), and use it for their chip, mini note, owner chips and note.
- **Do** set every amount in Archivo at 110 to 125% width with tabular figures, with the receipt currency's symbol at 0.42em.
- **Do** let long figures shrink in place (0.78em past 9 characters, 0.62em past 12) rather than wrap.
- **Do** keep touch targets at 44px or more and inputs at 16px or more.
- **Do** keep sections flat (1px Polymer Line top rule, no fill, no shadow) and reserve lift for notes, the shell, and transient layers.
- **Do** use Warn Amber on Warn Wash as the single state treatment for things that need attention, including stale rates.
- **Do** gate hover styles behind `(hover: hover)` and honour reduced motion.

### Don't:
- **Don't** use a note colour for anything that is not a person, including success, links or decoration.
- **Don't** draw guilloche line work outside a full note.
- **Don't** add an accent beyond Hub Orange, or a white-card fintech look.
- **Don't** put white text on Hub Orange; it takes black (#000) only.
- **Don't** set body text or labels in the expanded width.
- **Don't** hard-code "RM"; the mark comes from the receipt currency.
- **Don't** let an amount change width as it updates; keep figures tabular.
