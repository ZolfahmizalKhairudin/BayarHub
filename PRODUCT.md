# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite (user's choice). Client-only, no backend or accounts; bills persist in the browser (localStorage). Mobile-first.

## Users

Groups of friends sharing a meal out, and housemates sharing recurring household bills (utilities, groceries). One person holds the receipt and their phone, enters the bill, and tells everyone what they owe. Primary context is Malaysia ("bayar" = pay); currency defaults to RM.

## Product Purpose

Split a bill fast and fairly on a phone. Two ways to split:
- **Equal:** total divided across people.
- **By item (unequal):** each item is assigned to one or more people (shared items divide among those who had them), as with food where everyone orders differently.

Tax is a single editable percentage, applied to the subtotal and shared in proportion to each person's subtotal. Success: the person holding the receipt gets everyone's correct amount in under a minute and can send a summary to the group chat.

## Positioning

Built for the table, not the spreadsheet: one-handed entry on a phone, item-level fairness, and amounts that add up exactly to the receipt total (rounding remainders are reconciled, not lost).

## Capabilities and Constraints

- People: add, rename, remove.
- Items: name, price, quantity (optional); assign to any subset of people.
- Tax: one percentage, proportional split. (Inferred: user chose "single tax %"; no separate service charge.)
- Per-person breakdown: items share, tax share, total.
- Share summary as text (Web Share API, copy fallback) for WhatsApp etc.
- Saved bill history on the device.
- Rounding: to RM 0.01; per-person amounts must sum to the bill total.

## Brand Commitments

Name: BayarHub. Logo (user-supplied, 17 Dec 2026): "Bayar" in white bold sans on a black bar, "hub" in black on a rounded orange (#f7971d) tab. The app shell is black with orange as the action colour. Note: the logo is a deliberate parody of an existing adult-site logo; trademark risk was flagged to the user.

## Evidence on Hand

None. Demo content is synthetic.

## Product Principles

1. Thumb first: every core action reachable one-handed on a phone.
2. The numbers must add up: totals always reconcile to the receipt.
3. Fair by default: unequal split is as easy as equal split.
4. No signup, no friction: open and split.

## Accessibility & Inclusion

WCAG AA contrast, large touch targets (≥44px), works with screen readers and reduced motion.
