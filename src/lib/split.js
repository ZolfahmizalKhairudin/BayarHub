import { currency, stepOf } from './currencies.js';

// All money is handled in integer hundredths (sen) so totals always reconcile.
// Currencies without a minor unit (Rp, ₫, ¥) split in whole units (step 100).

export function toCents(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value * 100) : 0;
  const n = parseFloat(String(value ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function parseRate(value) {
  const n = parseFloat(String(value ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * Split `total` cents across `weights` so the parts sum exactly to `total`
 * (largest-remainder method; ties go to the earlier index).
 */
export function allocate(total, weights, step = 1) {
  if (step > 1) return allocate(Math.round(total / step), weights).map((u) => u * step);
  const sum = weights.reduce((a, w) => a + Math.max(0, w), 0);
  if (!weights.length) return [];
  if (sum <= 0 || total === 0) return weights.map(() => 0);
  const raw = weights.map((w) => (Math.max(0, w) / sum) * total);
  const parts = raw.map(Math.floor);
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) parts[order[k].i] += 1;
  return parts;
}

/**
 * How many of a multi-unit item each owner had (missing = 1), or null when the item is split
 * evenly: one unit, or nobody gave a count.
 */
export function unitsOf(item, owners) {
  if (Math.round(item.qty || 1) <= 1 || !item.units) return null;
  if (!owners.some((id) => item.units[id] > 1)) return null;
  return owners.map((id) => Math.max(1, Math.round(item.units[id] || 1)));
}

/** Each owner pays for the units they had; units nobody counted are shared evenly among them. */
export function unitWeights(counts, qty) {
  const claimed = counts.reduce((a, b) => a + b, 0);
  if (claimed >= qty) return counts;
  return counts.map((c) => c * counts.length + (qty - claimed));
}

export function taxOf(subtotal, rate, step = 1) {
  return Math.round((subtotal * rate) / 100 / step) * step;
}

/**
 * @returns {{
 *   subtotal:number, tax:number, total:number, unassigned:number, unassignedCount:number,
 *   people: Array<{id:string, lines:Array<{itemId:string,name:string,amount:number,of:number}>, subtotal:number, tax:number, total:number}>
 * }}
 */
export function computeSplit(bill) {
  const rate = parseRate(bill.taxRate);
  const step = stepOf(bill.currency);
  const people = bill.people.map((p) => ({ id: p.id, lines: [], subtotal: 0, tax: 0, total: 0 }));
  const byId = new Map(people.map((p) => [p.id, p]));

  if (bill.mode === 'equal') {
    const subtotal = toCents(bill.equalAmount);
    const tax = taxOf(subtotal, rate, step);
    const total = subtotal + tax;
    if (!people.length) return { subtotal, tax, total, unassigned: total, unassignedCount: 0, people };
    const ones = people.map(() => 1);
    const totals = allocate(total, ones, step);
    const taxes = allocate(tax, ones, step);
    people.forEach((p, i) => {
      p.total = totals[i];
      p.tax = taxes[i];
      p.subtotal = totals[i] - taxes[i];
    });
    return { subtotal, tax, total, unassigned: 0, unassignedCount: 0, people };
  }

  let subtotal = 0;
  let unassigned = 0;
  let unassignedCount = 0;
  for (const item of bill.items) {
    const line = toCents(item.price) * Math.max(1, Math.round(item.qty || 1));
    subtotal += line;
    const owners = item.sharedBy.filter((id) => byId.has(id));
    if (!owners.length) {
      if (line > 0) {
        unassigned += line;
        unassignedCount += 1;
      }
      continue;
    }
    const counts = unitsOf(item, owners);
    allocate(line, counts ? unitWeights(counts, Math.max(1, Math.round(item.qty || 1))) : owners.map(() => 1), step).forEach((amount, i) => {
      const p = byId.get(owners[i]);
      p.subtotal += amount;
      p.lines.push(counts ? { itemId: item.id, name: item.name, amount, n: counts[i] } : { itemId: item.id, name: item.name, amount, of: owners.length });
    });
  }

  const tax = taxOf(subtotal, rate, step);
  const taxes = allocate(tax, [...people.map((p) => p.subtotal), unassigned], step);
  people.forEach((p, i) => {
    p.tax = taxes[i];
    p.total = p.subtotal + p.tax;
  });
  const unassignedTotal = unassigned + (taxes[people.length] ?? 0);
  return { subtotal, tax, total: subtotal + tax, unassigned: unassignedTotal, unassignedCount, people };
}

/**
 * Convert a finished split into another currency. The converted grand total is
 * shared in proportion to each person's total, so converted amounts also add up.
 */
export function convertSplit(split, rate, to) {
  const step = stepOf(to);
  const total = Math.round((split.total * rate) / step) * step;
  const parts = allocate(total, [...split.people.map((p) => p.total), split.unassigned], step);
  return { currency: to, rate, total, people: parts.slice(0, -1), unassigned: parts.at(-1) };
}

export function formatMoney(cents, code = 'MYR', { symbol = true } = {}) {
  const c = currency(code);
  const s = (Math.abs(cents) / 100).toLocaleString('en-MY', {
    minimumFractionDigits: c.decimals,
    maximumFractionDigits: c.decimals,
  });
  return `${cents < 0 ? '-' : ''}${symbol ? `${c.symbol} ` : ''}${s}`;
}

export const formatRM = (cents, opts) => formatMoney(cents, 'MYR', opts);
