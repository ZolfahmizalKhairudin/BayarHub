import { describe, it, expect } from 'vitest';
import { applyClaims, groupBalances, lastClaim, leaderboard, pairBreakdown, settle } from './groups.js';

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

describe('applyClaims', () => {
  const bill = {
    id: 'x', name: 'x', mode: 'items', taxRate: '0', currency: 'MYR', paidBy: 'me', createdAt: 1,
    people: [{ id: 'me', name: 'Me' }, { id: 'aina', name: 'Aina' }],
    items: [
      { id: 'i1', name: 'Rice', price: '10', qty: 1, sharedBy: ['me'] },
      { id: 'i2', name: 'Tea', price: '4', qty: 1, sharedBy: ['me', 'aina'] },
    ],
  };
  it('puts members on items they tapped and takes them off ones they untapped', () => {
    const out = applyClaims(
      { ...bill, claims: { i1: { aina: { on: true, at: 5 }, hafiz: { on: true, at: 6 } }, i2: { aina: { on: false, at: 7 } } } },
      { hafiz: { name: 'Hafiz' } },
    );
    expect(out.items[0].sharedBy).toEqual(['me', 'aina', 'hafiz']);
    expect(out.items[1].sharedBy).toEqual(['me']);
    expect(out.people.map((p) => p.name)).toEqual(['Me', 'Aina', 'Hafiz']);
  });
  it('skips taps the owner already took in', () => {
    const out = applyClaims({ ...bill, claimsSeen: 6, claims: { i2: { aina: { on: false, at: 6 } } } });
    expect(out.items[1].sharedBy).toEqual(['me', 'aina']);
    expect(lastClaim({ claims: { i2: { aina: { on: false, at: 6 } }, i1: { me: { on: true, at: 9 } } } })).toBe(9);
  });
  it('counts a tapped item in the balances', () => {
    const group = { currency: 'MYR', members: {}, payments: [], bills: { x: { ...bill, claims: { i1: { aina: { on: true, at: 1 } } } } } };
    // Rice 10 now split me/aina: aina owes 5 + tea 2
    expect(groupBalances(group).net).toEqual({ me: 700, aina: -700 });
  });
});

describe('leaderboard', () => {
  it('ranks by each person\'s own share, and tracks what they paid', () => {
    const group = { currency: 'MYR', members: {}, payments: [], bills: { a: equalBill('a', 90, 'me'), b: equalBill('b', 30, 'aina', { people: [{ id: 'aina', name: 'Aina' }, { id: 'hafiz', name: 'Hafiz' }] }) } };
    const rows = leaderboard(groupBalances(group)).filter((r) => r.spent > 0);
    expect(rows.map((r) => [r.id, r.spent, r.paid])).toEqual([
      ['aina', 4500, 3000],
      ['hafiz', 4500, 0],
      ['me', 3000, 9000],
    ]);
  });
});
