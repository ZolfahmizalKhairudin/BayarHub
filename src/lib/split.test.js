import { describe, it, expect } from 'vitest';
import { allocate, computeSplit, convertSplit, toCents, formatRM, formatMoney } from './split.js';

const people = [
  { id: 'a', name: 'Aisyah' },
  { id: 'b', name: 'Ravi' },
  { id: 'c', name: 'Mei Ling' },
];
const sum = (xs) => xs.reduce((s, x) => s + x, 0);

describe('allocate', () => {
  it('splits exactly with remainders to earliest largest fractions', () => {
    expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(sum(allocate(1001, [3, 5, 7]))).toBe(1001);
  });
  it('returns zeros when weights are all zero', () => {
    expect(allocate(500, [0, 0])).toEqual([0, 0]);
  });
});

describe('toCents', () => {
  it('parses money strings', () => {
    expect(toCents('12.345')).toBe(1235);
    expect(toCents('RM 4.50')).toBe(450);
    expect(toCents('')).toBe(0);
  });
});

describe('computeSplit equal', () => {
  it('splits total incl. tax equally and reconciles', () => {
    const r = computeSplit({ mode: 'equal', equalAmount: '100', taxRate: '6', people, items: [] });
    expect(r.tax).toBe(600);
    expect(r.total).toBe(10600);
    expect(r.people.map((p) => p.total)).toEqual([3534, 3533, 3533]);
    expect(sum(r.people.map((p) => p.total))).toBe(r.total);
    expect(sum(r.people.map((p) => p.tax))).toBe(r.tax);
  });
});

describe('computeSplit by item', () => {
  const bill = {
    mode: 'items',
    taxRate: '10',
    people,
    items: [
      { id: '1', name: 'Nasi lemak', price: '14.90', qty: 1, sharedBy: ['a'] },
      { id: '2', name: 'Roti canai', price: '2.00', qty: 3, sharedBy: ['b'] },
      { id: '3', name: 'Ikan bakar', price: '38.00', qty: 1, sharedBy: ['a', 'b', 'c'] },
    ],
  };
  it('assigns items and spreads tax proportionally', () => {
    const r = computeSplit(bill);
    expect(r.subtotal).toBe(1490 + 600 + 3800);
    expect(r.tax).toBe(589);
    const [a, b, c] = r.people;
    expect(a.subtotal).toBe(1490 + 1267);
    expect(b.subtotal).toBe(600 + 1267);
    expect(c.subtotal).toBe(1266);
    expect(sum(r.people.map((p) => p.total))).toBe(r.total);
    expect(r.unassigned).toBe(0);
  });
  it('reports unassigned items without losing money', () => {
    const r = computeSplit({ ...bill, items: [...bill.items, { id: '4', name: 'Teh', price: '3', qty: 1, sharedBy: [] }] });
    expect(r.unassignedCount).toBe(1);
    expect(sum(r.people.map((p) => p.total)) + r.unassigned).toBe(r.total);
  });
});

describe('formatRM', () => {
  it('formats ringgit', () => {
    expect(formatRM(123456)).toBe('RM 1,234.56');
  });
});

describe('currencies', () => {
  it('splits zero-decimal currencies in whole units', () => {
    const r = computeSplit({ mode: 'equal', currency: 'IDR', equalAmount: '100000', taxRate: '11', people, items: [] });
    expect(r.total).toBe(11100000);
    r.people.forEach((p) => expect(p.total % 100).toBe(0));
    expect(sum(r.people.map((p) => p.total))).toBe(r.total);
  });
  it('converts and still reconciles', () => {
    const r = computeSplit({ mode: 'equal', equalAmount: '100', taxRate: '6', people, items: [] });
    const c = convertSplit(r, 3712.4567, 'IDR');
    expect(sum(c.people) + c.unassigned).toBe(c.total);
    c.people.forEach((p) => expect(p % 100).toBe(0));
    expect(formatMoney(c.total, 'IDR')).toBe('Rp 393,520');
  });
});
