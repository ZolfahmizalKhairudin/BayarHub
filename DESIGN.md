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

<!-- impeccable:design-map -->
Name: BayarHub
Colors (OKLCH; lines are rgb alpha): primary: shell-black oklch(0% 0 0); primary: hub-orange oklch(76% 0.164 64.5); primary: on-hub oklch(0% 0 0); secondary: note-* series, all L 50%; tertiary: warn-amber oklch(55% 0.131 58); danger: oklch(50% 0.17 25) (destructive ghost text only); neutral: polymer-ground oklch(94% 0 0); line: polymer-line rgb(0 0 0 / 0.12) (+22 more in the sidecar)
Fonts: Archivo Variable (display, headline, title, wordmark, title-sm, button, button-md, body, label, caption, micro)
Type sizes: display clamp(38px, 11vw, 48px), headline 32px, title 22px, wordmark 19px, title-sm 16px, button 16px, button-md 15px, body 16px, label 14px, caption 13px, micro 12px
Spacing: s-1 4px, s-2 8px, s-3 12px, s-4 16px (= --pad), s-5 24px, s-6 32px
Control heights: h-md 44px, h-lg 52px (big money field 64px is the one exception)
Radius: xs 4px, sm 8px, md 12px, lg 16px, xl 24px, pill 999px; nested = outer - padding
Buttons: .btn (lg 52px default, .md 44px) x primary / secondary / ghost / danger; .btn-row pairs two; .grow, .full, .start
North Star: "Every Person Is a Banknote"
Rules:
- The One Note Per Person Rule. A person's colour is fixed by their position in the list; never use a note colour for anything that is not a person.
- The Quiet Colour Rule. Person colour is a dot (chips, mini strip, owner pills, share image) and a thin band on the result note; surfaces stay neutral and the selected owner pill is ink. Hub Orange is the only large colour field.
- The Hub Orange Rule. Hub Orange marks the action and the current choice, always with black text.
- The OKLCH Palette Rule. Solid colours in OKLCH, never HSL; notes all at L 50%; mixes and gradients interpolate `in oklch`.
- The Alpha Line Rule. Borders, dividers and washes are rgb alpha (rgb(0 0 0 / 0.12)), never solid hex.
- The Two Widths Rule. Money is expanded (110 to 125%), words are normal width.
- The Matched Stroke Rule. Icon stroke 2.5 beside 700+ text, 2.25 beside 600, 2 on its own.
- The One Scale Rule. Spacing is an --s-* step; control height is --h-md or --h-lg.
- The Dynamic Viewport Rule. 100dvh, never 100vh.
- The Only Notes Are Lifted Rule. Coloured shadow belongs to notes alone.
- The Lighter Surface Rule. If dark mode is added, depth comes from lighter surfaces, not shadows.
- The Nested Radius Rule. Inner radius = outer radius - padding, as calc() (segment, chip-x, note frame, rate-line button, toast button).
- The Guilloche Stays On The Note Rule. Line work on full notes only.
- The Blurred Swap Rule. Outgoing icons fade with blur(4px); reuse .swap-ico.
- The Faded Edge Rule. Carousels (strip, quick chips) mask edges at 15% / 85%, only on the side with more content (data-more-l / data-more-r); reuse .fade-x.
- The Multiply Product Rule. Shots on white use mix-blend-mode: multiply (the receipt thumbnail).
Contrast: Hub Orange on Ground 1.87:1; the selected preset adds an Ink border for state. Black on orange 9.4:1.
Don't:
- Don't use a note colour for anything that is not a person.
- Don't put white text on Hub Orange, or add an accent beyond it.
- Don't use solid hex greys for borders, HSL for colour, or 100vh.
- Don't set body text or labels in the expanded width; don't hard-code "RM".
- (+4 more)
Do:
- Do build controls at 44px or 52px and space from the 4px scale.
- Do use .btn looks and .btn-row instead of one-off buttons.
- Do make destructive bulk actions undoable from the toast (Clear all -> Undo).
- Do keep sections flat and reserve lift for notes, the shell and transient layers.
- (+9 more)
Components (19): Logo lockup, Buttons, Segmented control, Person chips, Owner chips, Icon swap, Fields, Presets and quick chips, Edge-faded scrollers, Sections, Rate line, Notes, Mini notes, Shell, Unassigned warning, Toast, Receipt scan sheet, Bottom sheet, Icon button
Full: .impeccable/design-full.md (read a section when you need its detail)
