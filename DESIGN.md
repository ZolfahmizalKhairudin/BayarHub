---
name: BayarHub
description: Split a bill at the table, one note per person.
colors:
  polymer-ground: "#e9eeec"
  polymer-surface: "#f8faf9"
  polymer-line: "#cfd8d5"
  segment-track: "#dbe3e0"
  ink: "#12262b"
  ink-muted: "#44585c"
  ink-faint: "#55676b"
  shell-teal: "#0e3b40"
  shell-teal-lift: "#15525a"
  on-shell: "#e8f3f1"
  on-shell-muted: "#a9c8c5"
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
    backgroundColor: "{colors.shell-teal}"
    textColor: "{colors.on-shell}"
    rounded: "{rounded.r}"
    padding: "0 20px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.shell-teal-lift}"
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
    textColor: "{colors.shell-teal-lift}"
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
    backgroundColor: "{colors.shell-teal}"
    textColor: "{colors.on-shell}"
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
    backgroundColor: "{colors.shell-teal}"
    textColor: "{colors.on-shell}"
    rounded: "0 0 22px 22px"
    padding: "8px 16px 14px"
---

# Design System: BayarHub

<!-- impeccable:design-map -->
Name: BayarHub
Colors: primary: shell-teal #0e3b40; secondary: note-blue #2a59a8; tertiary: warn-amber #a85a00; neutral: polymer-ground #e9eeec; primary: shell-teal-lift #15525a; primary: on-shell #e8f3f1 (+14 more in the sidecar)
Fonts: Archivo Variable (display, headline, title, title-sm, body, label, caption, micro)
Type sizes: display clamp(38px, 11vw, 48px), headline 32px, title 22px, title-sm 16px, body 16px, label 14px, caption 13px, micro 12px
Spacing: xs 4px, tight 6px, sm 8px, gap 10px, stack 14px, pad 16px
Radius: xs 6px, mini 8px, r-sm 10px, chip 12px, r 14px, note 16px, shell 22px, pill 999px
North Star: "Every Person Is a Banknote"
Rules:
- The One Note Per Person Rule. A person's colour is fixed by their position in the list and is the only colour that represents them; never assign a note colour to anything that is not a person.
- The Colour Is Content Rule. Person colour fills the surface (the note, the mini note, the person chip, the selected owner chip) rather than tinting a border or a dot.
- The Two Widths Rule. Money is expanded (110 to 125%), words are normal width.
- The Only Notes Are Lifted Rule. Sections, fields and mini notes stay flat, and person chips carry only a 1px neutral contact shadow; coloured shadow belongs to notes alone.
- The Guilloche Stays On The Note Rule. Line work belongs to full note surfaces only; never use it on mini notes, chips, the page, the header or sections.
Don't:
- Don't use a note colour for anything that is not a person, including success, links or decoration.
- Don't draw guilloche line work outside a full note.
- Don't add a second accent colour or a white-card, single-accent fintech look.
- Don't set body text or labels in the expanded width.
- Don't hard-code "RM"; the mark comes from the receipt currency.
- Don't let an amount change width as it updates; keep figures tabular.
Do:
- Do give every person exactly one note colour, in series order (blue, green, red, orange, teal, purple), and use it for their chip, mini note, owner chips and note.
- Do set every amount in Archivo at 110 to 125% width with tabular figures, with the receipt currency's symbol at 0.42em.
- Do let long figures shrink in place (0.78em past 9 characters, 0.62em past 12) rather than wrap.
- Do keep touch targets at 44px or more and inputs at 16px or more.
- (+3 more)
Components (21): Buttons, Segmented control, Person chips, Owner chips, Fields, Sections, Rate line, Mini notes, Shell, Unassigned warning, Bottom sheet, Named Rules, Primary Button, Secondary Button, Segmented Control, Owner Chips, Person Chips, Money Field, Select Field, Person Note, Shell Header
Full: .impeccable/design-full.md (read a section when you need its detail)
