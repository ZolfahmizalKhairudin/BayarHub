import { describe, it, expect } from 'vitest';
import { groupBalances, pairBreakdown, settle } from './groups.js';

const people = [
  { id: 'me', name: 'Me' },
  { id: 'aina', name: 'Aina' },
  { id: 'hafiz', name: 'Hafiz' },
];
const equalBill = (id, amount, paidBy, extra = {}) => ({
  id, name: id, mode: 'equal', taxRate: '0', currency: 'MYR', equalAmount: String(amount),
  paidBy, people, items: [], createdAt: 1, ...extra,
});

describe('groupBalances', () => {
  it('nets several bills paid by different people into the fewest payments', () => {
    const group = {
      currency: 'MYR',
      bills: {
        a: equalBill('a', 90, 'me'), // each owes 30 to me
        b: equalBill('b', 30, 'aina'), // each owes 10 to aina
      },
      payments: [],
    };
    const { net, transfers } = groupBalances(group);
    // me: +60 -10 = +50; aina: -30 +20 = -10; hafiz: -30 -10 = -40
    expect(net).toEqual({ me: 5000, aina: -1000, hafiz: -4000 });
    expect(transfers).toEqual([
      { from: 'hafiz', to: 'me', amount: 4000 },
      { from: 'aina', to: 'me', amount: 1000 },
    ]);
  });

  it('takes payments off and skips bills nobody paid for yet', () => {
    const group = {
      currency: 'MYR',
      bills: { a: equalBill('a', 90, 'me'), b: equalBill('b', 60, '') },
      payments: [{ from: 'aina', to: 'me', amount: 3000 }],
    };
    const r = groupBalances(group);
    expect(r.transfers).toEqual([{ from: 'hafiz', to: 'me', amount: 3000 }]);
    expect(r.notCounted.map((n) => n.reason)).toEqual(['no-payer']);
  });

  it('converts bills in another currency at their saved rate', () => {
    const group = {
      currency: 'MYR',
      bills: { t: equalBill('t', 300, 'aina', { currency: 'THB', groupRate: 0.1228 }) },
      payments: [],
    };
    const { transfers } = groupBalances(group);
    // 100 THB each = RM 12.28
    expect(transfers).toEqual([
      { from: 'me', to: 'aina', amount: 1228 },
      { from: 'hafiz', to: 'aina', amount: 1228 },
    ]);
  });

  it('rounds to whole units for whole-unit group currencies', () => {
    expect(settle({ a: 1234500, b: -1234500 }, 100)).toEqual([{ from: 'b', to: 'a', amount: 1234500 }]);
  });
});

describe('pairBreakdown', () => {
  it('lists the bills and payments between two people and adds up to their transfer', () => {
    const group = {
      currency: 'MYR',
      bills: { a: equalBill('a', 90, 'me'), b: equalBill('b', 30, 'aina') },
      payments: [{ id: 'p', from: 'hafiz', to: 'me', amount: 500, at: '2026-01-01' }],
    };
    const bal = groupBalances(group);
    const aina = pairBreakdown(group, bal, 'me', 'aina');
    expect(aina.lines.map((l) => l.amount)).toEqual([3000, -1000]);
    expect(aina.total).toBe(1000); // aina pays me 10
    expect(aina.through).toBe(-1000); // the other 10 is evened out through hafiz
    const hafiz = pairBreakdown(group, bal, 'me', 'hafiz');
    expect(hafiz.lines.map((l) => l.amount)).toEqual([3000, -500]);
    expect(hafiz.total).toBe(3500);
    expect(hafiz.lines.reduce((s, l) => s + l.amount, 0) + hafiz.through).toBe(hafiz.total);
  });
});
